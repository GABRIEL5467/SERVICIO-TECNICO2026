package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.FacturaScanRequest;
import com.taller.serviciotecnico.dto.FacturaScanResponse;
import com.taller.serviciotecnico.dto.ItemFacturaExtraido;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.util.CalculadoraErpUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import jakarta.annotation.PostConstruct;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class FacturaIaService {

	private static final BigDecimal MARGEN_DEFECTO = new BigDecimal("25.0000");
	private static final BigDecimal BONIFICACION_COSTO = new BigDecimal("0.0100");

	private RestClient restClient;
	private final ObjectMapper objectMapper;
	private final RepuestoRepository repuestoRepository;
	private final GeminiRetry geminiRetry;

	@Value("${gemini.api.url:}")
	private String geminiUrl;
	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	public FacturaIaService(ObjectMapper objectMapper, RepuestoRepository repuestoRepository,
			GeminiRetry geminiRetry) {
		this.objectMapper = objectMapper;
		this.repuestoRepository = repuestoRepository;
		this.geminiRetry = geminiRetry;
	}

	@PostConstruct
	public void init() {
		this.restClient = RestClient.builder().baseUrl(geminiUrl).defaultHeader("x-goog-api-key", geminiApiKey).build();
	}

	public FacturaScanResponse escanear(FacturaScanRequest request) {
		String prompt = buildPrompt(request.margenGananciaPorcentaje() != null ? request.margenGananciaPorcentaje() : 25.0);
		try {
			Map<String, Object> inlineData = Map.of("mimeType", request.mimeType(), "data", request.archivoBase64());
			Map<String, Object> body = Map.of(
					"contents", List.of(Map.of("parts", List.of(
							Map.of("text", prompt),
							Map.of("inlineData", inlineData)
					))),
					"generationConfig", Map.of("temperature", 0.1, "responseMimeType", "application/json")
			);
			String responseBody = geminiRetry.postWithRetry(restClient, body);
			return parseResponse(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (factura): " + e.getMessage(), e);
		}
	}

	private String buildPrompt(double margenGananciaPorcentaje) {
		BigDecimal margenBd = new BigDecimal(String.valueOf(margenGananciaPorcentaje)).setScale(4, RoundingMode.HALF_UP);
		return """
			Eres un asistente contable y de bodega experto en lectura de facturas comerciales y RIDE electronicos del SRI (Ecuador).
			Extrae la cabecera de la factura y TODAS las filas de la tabla de detalle, UNA POR UNA, sin agrupar ni omitir ninguna.
			Reglas críticas:
- RESPETA EXACTAMENTE las mismas líneas/filas de la tabla de la factura original. Si una fila dice "Cant: 3" y tiene 3 IMEIs/series debajo, devuelve UN SOLO objeto en "items" con "cantidad": 3 y los 3 IMEIs dentro de "seriesDetectadas": ["imei1","imei2","imei3"]. NO crees 3 filas separadas de cantidad 1.
- Cada fila de la tabla es una línea independiente, incluso si el mismo producto aparece en varias filas.
			- Para cada línea extrae TODOS los campos solicitados abajo.
			- Ignora líneas de subtotales, IVA, totales o pie de pagina que no sean productos/fletes.
			- EXTRACCIÓN DE PRECIOS (CRÍTICO): Para cada fila de detalle, lee la columna de precio unitario de la tabla. Busca encabezados como "Precio Unitario", "Valor Unitario", "P.Unit.", "P.U.", "Precio", "Valor", "Costo Unitario". El campo "precioUnitarioLista" es el precio unitario bruto de cada línea y DEBE ser el valor real de esa columna, nunca 0 cuando exista un precio en el documento. Si la tabla tiene una columna de precios, extrae cada precio de su fila correspondiente.
			- "totalFactura": lee el bloque de totales finales buscando específicamente "VALOR TOTAL", "Total", "Importe Total" o "Total a Pagar". Es el monto final que ya incluye el IVA 15%. Este campo DEBE ser el valor real del documento, nunca 0 cuando exista un total en el PDF.
			- "subtotalSinIva": subtotal de la factura antes de IVA (busca "Subtotal", "Subtotal 15%", "Subtotal 0%"). Nunca 0 cuando exista un subtotal.
			- "totalIva15": valor del IVA 15% (busca "IVA 15%", "Impuesto", "Valor IVA"). Nunca 0 cuando exista un IVA en el documento.
			- "numeroAutorizacion" es la clave de acceso SRI de 49 dígitos (si aparece).
			- "fechaEmision" formato YYYY-MM-DD.
			- "costoUnitarioNeto" = (precioUnitarioLista * cantidad - descuentoLineaUsd) / cantidad, con 4 decimales (HALF_UP). Este es el costo real para Costo Promedio Ponderado.
			- Si descuentoLineaUsd == precioUnitarioLista * cantidad (o subtotalLineaNeto <= 0.01), esBonificacion = true y costoUnitarioNeto = 0.0100.
			- "tipoLinea": "PRODUCTO_SERIALIZADO" si tiene IMEIs/series debajo o es telefono/laptop/equipo; "PRODUCTO_NORMAL" si es accesorio sin serie; "SERVICIO_FLETE" si es flete, envio o seguro de transporte.
- "categoriaMargen": "EQUIPO" si la descripcion corresponde a telefono celular/smartphone, laptop, computadora de escritorio, tablet, impresora o monitor; "REPUESTO_ACCESORIO" si es repuesto interno (SSD, RAM, pantalla, bateria, teclado), accesorio (smartwatch/band, audifonos, cargadores, fundas) o consumible.
			- "seriesDetectadas": arreglo con TODOS los IMEIs/numeros de serie impresos inmediatamente debajo de esa fila (ej: ["355905240858739","355905240858747"]).
			- Para SERVICIO_FLETE no crear series ni stock en inventario.
			- "precioVentaSinIva" = costoUnitarioNeto / (1 - margenReal/100) con margen 25%, a 4 decimales. Si esBonificacion=true, precioVentaSinIva = 0.00.
			- "precioVentaConIva" = precioVentaSinIva * 1.15, a 4 decimales.
			- "margenRealPorcentaje" = 25.0000 (o el sugerido por el usuario).
			- "utilidadUsd" = precioVentaSinIva - costoUnitarioNeto, a 4 decimales.
			- "recargoCostoPorcentaje" = (precioVentaSinIva - costoUnitarioNeto) / costoUnitarioNeto * 100, a 4 decimales.
			- "descripcion": nombre completo incluyendo color o variante al final (ej: "Telefono Tecno Spark 50 5G KN8 18gb (6gb+12gb) + 256gb champ"). No recortes ni abrevies la descripción.
- Para el total de la factura, lee el bloque de totales finales buscando específicamente el campo "VALOR TOTAL" (monto final que ya incluye el IVA 15%, ej. 5118.55). Verifica matemáticamente que subtotalSinIva + totalIva15 == totalFactura.
Devuelve UNICAMENTE el JSON valido sin bloques markdown con estas claves:
- Todos los valores numericos deben ser los reales extraidos del documento (nunca 0 cuando exista un precio/cantidad/subtotal/total en el PDF/XML/imagen).
- Usa punto decimal (.) y no incluyas simbolos $ ni comas.
- Las claves exactas para los items son: "precioUnitarioLista" para COSTO LISTA, "descuentoLineaUsd" para DSCTO y "costoUnitarioNeto" para COSTO NETO UNITARIO; para la cabecera usa "totalFactura" para Total Factura.
			1. "proveedor": string (Razon Social, ej: "CONEDERA S.A.")
			2. "rucProveedor": string (ej: "0992415290001")
			3. "numeroFactura": string (ej: "043-001-000052178")
			4. "numeroAutorizacion": string (clave de acceso SRI de 49 digitos, vacio si no aplica)
			5. "fechaEmision": string (YYYY-MM-DD)
			6. "subtotalSinIva": numero decimal (subtotal de la factura antes de IVA)
			7. "totalDescuento": numero decimal (total de descuentos de la factura)
			8. "totalIva15": numero decimal (total IVA 15%)
			9. "totalFactura": numero decimal (total final de la factura)
			10. "items": arreglo de objetos con claves:
				- "codigoProveedor": string (codigo principal de la factura, ej: "008003002TNOKN8")
				- "descripcion": string (nombre completo con variante/color, ej: "Telefono Tecno Spark 50 5G KN8 18gb (6gb+12gb) + 256gb champ")
				- "cantidad": integer
				- "precioUnitarioLista": decimal (precio unitario bruto antes de descuento)
				- "descuentoLineaUsd": decimal (descuento monetario de esa linea)
				- "subtotalLineaNeto": decimal ((cantidad * precioUnitarioLista) - descuentoLineaUsd)
				- "costoUnitarioNeto": decimal (subtotalLineaNeto / cantidad, 4 decimales)
				- "tipoLinea": string ("PRODUCTO_SERIALIZADO" | "PRODUCTO_NORMAL" | "SERVICIO_FLETE")
				- "categoriaMargen": string ("EQUIPO" | "REPUESTO_ACCESORIO")
				- "esBonificacion": boolean (true si subtotalLineaNeto <= 0.01)
				- "seriesDetectadas": arreglo de strings (todos los IMEIs/series de esa fila)
				- "precioVentaSinIva": decimal (sugerido con margen 25%)
				- "precioVentaConIva": decimal (precioVentaSinIva * 1.15)
				- "margenRealPorcentaje": decimal (25.0000 por defecto)
				- "utilidadUsd": decimal (precioVentaSinIva - costoUnitarioNeto)
				- "recargoCostoPorcentaje": decimal ((precioVentaSinIva - costoUnitarioNeto) / costoUnitarioNeto * 100)
			""";
	}

	private FacturaScanResponse parseResponse(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			JsonNode json = objectMapper.readTree(content.asText(""));

			String proveedor = json.path("proveedor").asText("");
			String rucProveedor = json.path("rucProveedor").asText("");
			String numeroFactura = json.path("numeroFactura").asText("");
			String numeroAutorizacion = json.path("numeroAutorizacion").asText("");
			String fechaEmision = json.path("fechaEmision").asText("");
			BigDecimal subtotalSinIva = toBigDecimal(json.path("subtotalSinIva"));
			BigDecimal totalDescuento = toBigDecimal(json.path("totalDescuento"));
			BigDecimal totalIva15 = toBigDecimal(json.path("totalIva15"));
			BigDecimal totalFactura = toBigDecimal(json.path("totalFactura"));

			List<ItemFacturaExtraido> items = new ArrayList<>();
			JsonNode arr = json.path("items");
			if (arr.isArray()) {
				for (JsonNode it : arr) {
					String codigoProveedor = it.path("codigoProveedor").asText("");
					String descripcion = it.path("descripcion").asText("");
					Integer cantidad = it.path("cantidad").asInt(1);
					BigDecimal precioUnitarioLista = toBigDecimal(it.path("precioUnitarioLista"));
					BigDecimal descuentoLineaUsd = toBigDecimal(it.path("descuentoLineaUsd"));
					BigDecimal subtotalLineaNeto = toBigDecimal(it.path("subtotalLineaNeto"));
					BigDecimal costoUnitarioNeto = toBigDecimal(it.path("costoUnitarioNeto"));
					String tipoLinea = it.path("tipoLinea").asText("PRODUCTO_NORMAL");
					String categoriaMargen = it.path("categoriaMargen").asText("REPUESTO_ACCESORIO");
					boolean esBonificacion = it.path("esBonificacion").asBoolean(false);

					List<String> seriesDetectadas = new ArrayList<>();
					JsonNode seriesNode = it.path("seriesDetectadas");
					if (seriesNode.isArray()) {
						for (JsonNode s : seriesNode) {
							String serie = s.asText().trim();
							if (!serie.isBlank()) seriesDetectadas.add(serie);
						}
					}

					BigDecimal precioVentaSinIva = toBigDecimal(it.path("precioVentaSinIva"));
					BigDecimal precioVentaConIva = toBigDecimal(it.path("precioVentaConIva"));
					BigDecimal margenRealPorcentaje = toBigDecimal(it.path("margenRealPorcentaje"));
					if (margenRealPorcentaje == null || margenRealPorcentaje.compareTo(BigDecimal.ZERO) == 0) {
						if ("EQUIPO".equals(categoriaMargen)) {
							margenRealPorcentaje = new BigDecimal("20.0000");
						} else {
							margenRealPorcentaje = new BigDecimal("25.0000");
						}
					}
					BigDecimal utilidadUsd = toBigDecimal(it.path("utilidadUsd"));
					BigDecimal recargoCostoPorcentaje = toBigDecimal(it.path("recargoCostoPorcentaje"));

// Recalcular costoUnitarioNeto exacto con 4 decimales HALF_UP: (precioUnitarioLista * cantidad - descuentoLineaUsd) / cantidad
BigDecimal costoCalculado = null;
boolean precioUnitarioValido = precioUnitarioLista != null && precioUnitarioLista.compareTo(BigDecimal.ZERO) > 0;
if (precioUnitarioValido && cantidad != null && cantidad > 0) {
	costoCalculado = precioUnitarioLista.multiply(BigDecimal.valueOf(cantidad)).subtract(descuentoLineaUsd != null ? descuentoLineaUsd : BigDecimal.ZERO)
		.divide(BigDecimal.valueOf(cantidad), 4, RoundingMode.HALF_UP);
}
// esBonificacion solo es true si Gemini lo indica explícitamente Y el precio unitario es 0 (producto regalado)
boolean esBonificacionDelIa = it.path("esBonificacion").asBoolean(false);
if (precioUnitarioValido) {
	esBonificacion = false;
	costoUnitarioNeto = costoCalculado != null ? costoCalculado : BigDecimal.ZERO;
	subtotalLineaNeto = subtotalLineaNeto != null && subtotalLineaNeto.compareTo(BigDecimal.ZERO) > 0
		? subtotalLineaNeto
		: precioUnitarioLista.multiply(BigDecimal.valueOf(cantidad)).subtract(descuentoLineaUsd != null ? descuentoLineaUsd : BigDecimal.ZERO);
} else if (esBonificacionDelIa || (subtotalLineaNeto != null && subtotalLineaNeto.compareTo(new BigDecimal("0.01")) <= 0)) {
	esBonificacion = true;
	costoUnitarioNeto = BONIFICACION_COSTO;
	precioVentaSinIva = BigDecimal.ZERO;
	subtotalLineaNeto = BigDecimal.ZERO;
} else if (costoCalculado != null) {
	esBonificacion = false;
	costoUnitarioNeto = costoCalculado;
} else if (costoUnitarioNeto == null && subtotalLineaNeto != null && cantidad != null && cantidad > 0) {
	esBonificacion = false;
	costoUnitarioNeto = subtotalLineaNeto.divide(BigDecimal.valueOf(cantidad), 4, RoundingMode.HALF_UP);
}
if (costoUnitarioNeto == null) costoUnitarioNeto = BigDecimal.ZERO;

// Recalcular precios de venta cuando no es bonificación y hay costo válido
if (!esBonificacion && costoUnitarioNeto.compareTo(BigDecimal.ZERO) > 0) {
	if (precioVentaSinIva == null || precioVentaSinIva.compareTo(BigDecimal.ZERO) == 0) {
		precioVentaSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(costoUnitarioNeto, margenRealPorcentaje);
	}
	precioVentaConIva = CalculadoraErpUtil.calcularPrecioConIva15(precioVentaSinIva);
	utilidadUsd = CalculadoraErpUtil.calcularUtilidadNeta(precioVentaSinIva, costoUnitarioNeto);
	recargoCostoPorcentaje = CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(costoUnitarioNeto, precioVentaSinIva);
} else if (esBonificacion) {
	if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;
	if (precioVentaConIva == null) precioVentaConIva = BigDecimal.ZERO;
	if (utilidadUsd == null) utilidadUsd = BigDecimal.ZERO;
	if (recargoCostoPorcentaje == null) recargoCostoPorcentaje = BigDecimal.ZERO;
}

if (precioVentaSinIva == null) precioVentaSinIva = BigDecimal.ZERO;
if (precioVentaConIva == null) precioVentaConIva = BigDecimal.ZERO;
if (utilidadUsd == null) utilidadUsd = BigDecimal.ZERO;
if (recargoCostoPorcentaje == null) recargoCostoPorcentaje = BigDecimal.ZERO;

					// Buscar repuesto existente por codigo o nombre
					boolean existeEnInventario = false;
					Long repuestoIdExistente = null;
					if (!codigoProveedor.isBlank()) {
						Optional<Repuesto> porCodigo = repuestoRepository.findByCodigoIgnoreCase(codigoProveedor);
						if (porCodigo.isPresent()) {
							existeEnInventario = true;
							repuestoIdExistente = porCodigo.get().getId();
						}
					}
					if (!existeEnInventario && !descripcion.isBlank()) {
						Repuesto repNombre = repuestoRepository.findFirstByNombreIgnoreCase(descripcion);
						if (repNombre != null) {
							existeEnInventario = true;
							repuestoIdExistente = repNombre.getId();
						}
					}

					items.add(new ItemFacturaExtraido(
						codigoProveedor,
						descripcion,
						cantidad,
						precioUnitarioLista,
						descuentoLineaUsd,
						subtotalLineaNeto,
						costoUnitarioNeto,
						tipoLinea,
						categoriaMargen,
						esBonificacion,
						seriesDetectadas,
						precioVentaSinIva,
						precioVentaConIva,
						margenRealPorcentaje,
						utilidadUsd,
						recargoCostoPorcentaje,
						existeEnInventario,
						repuestoIdExistente
					));
				}
			}

			return new FacturaScanResponse(
				proveedor, rucProveedor, numeroFactura, numeroAutorizacion, fechaEmision,
				subtotalSinIva, totalDescuento, totalIva15, totalFactura, items
			);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de Gemini (factura): " + e.getMessage(), e);
		}
	}

	private BigDecimal toBigDecimal(JsonNode node) {
	if (node == null || node.isNull()) return BigDecimal.ZERO;
	String raw = node.isNumber() ? node.asText() : node.asText("");
	raw = raw.replace("$", "").replace(",", ".").trim();
	if (raw.isBlank()) return BigDecimal.ZERO;
	try {
		return new BigDecimal(raw).setScale(4, RoundingMode.HALF_UP);
	} catch (NumberFormatException e) {
		return BigDecimal.ZERO;
	}
}
}
