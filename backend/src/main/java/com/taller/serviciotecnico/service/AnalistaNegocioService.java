package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.AnalistaRequest;
import com.taller.serviciotecnico.dto.AnalistaResponse;
import com.taller.serviciotecnico.util.SqlSecurityValidator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import jakarta.annotation.PostConstruct;
import java.util.List;
import java.util.Map;

@Service
public class AnalistaNegocioService {

	private RestClient restClient;
	private final ObjectMapper objectMapper;
	private final JdbcTemplate jdbcTemplate;
	private final SqlSecurityValidator sqlSecurityValidator;
	private final GeminiRetry geminiRetry;

	@Value("${gemini.api.url:}")
	private String geminiUrl;

	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	public AnalistaNegocioService(ObjectMapper objectMapper, JdbcTemplate jdbcTemplate, SqlSecurityValidator sqlSecurityValidator,
			GeminiRetry geminiRetry) {
		this.objectMapper = objectMapper;
		this.jdbcTemplate = jdbcTemplate;
		this.sqlSecurityValidator = sqlSecurityValidator;
		this.geminiRetry = geminiRetry;
	}

	@PostConstruct
	public void init() {
		this.restClient = RestClient.builder()
				.baseUrl(geminiUrl)
				.defaultHeader("x-goog-api-key", geminiApiKey)
				.build();
	}

	public AnalistaResponse analizar(AnalistaRequest request) {
		String pregunta = request.pregunta();
		String sqlGenerado = null;

		// Paso 1: Generar SQL con Gemini
		try {
			String promptSql = """
					Eres un analista de datos experto en MySQL 8. Dada la siguiente pregunta del administrador de un taller de servicio tecnico, genera UNICAMENTE una consulta SELECT valida para MySQL 8 que responda la pregunta. La consulta debe estar limitada a un maximo de 50 filas (usa LIMIT 50). Devuelve SOLO un objeto JSON valido con la clave "sql" conteniendo la consulta. No incluyas texto adicional fuera del JSON.

					ESQUEMA DE TABLAS (simplificado):
					- ordenes_servicio (id BIGINT, cliente VARCHAR, cliente_cedula VARCHAR, cliente_telefono VARCHAR, cliente_email VARCHAR, cliente_direccion VARCHAR, descripcion TEXT, equipo_tipo VARCHAR, equipo_marca VARCHAR, equipo_modelo VARCHAR, equipo_numero_serie VARCHAR, equipo_accesorios VARCHAR, equipo_estado_fisico VARCHAR, chk_enciende BOOLEAN, chk_pantalla_intacta BOOLEAN, chk_carcasa_sin_golpes BOOLEAN, chk_tornillos_completos BOOLEAN, chk_cliente_respaldo BOOLEAN, estado ENUM('INGRESADO','EN_PROCESO','TERMINADO','ENTREGADO'), fecha_creacion DATETIME, fecha_actualizacion DATETIME, observaciones TEXT)
					- proformas (id BIGINT, numero VARCHAR, orden_id BIGINT, estado ENUM('BORRADOR','ENVIADA','APROBADA','RECHAZADA'), subtotal DECIMAL, iva_porcentaje DECIMAL, iva_monto DECIMAL, total DECIMAL, validez_dias INT, fecha_emision DATETIME, fecha_validez DATETIME, observaciones TEXT, fecha_aprobacion DATETIME)
					- proforma_detalles (id BIGINT, proforma_id BIGINT, tipo ENUM('MANO_DE_OBRA','REPUESTO'), descripcion VARCHAR, cantidad INT, precio_unitario DECIMAL, margen_real_porcentaje DECIMAL, precio_venta_sin_iva DECIMAL, precio_venta_con_iva DECIMAL, utilidad_usd DECIMAL, recargo_costo_porcentaje DECIMAL, repuesto_id BIGINT)
					- repuestos (id BIGINT, nombre VARCHAR, codigo VARCHAR, sku VARCHAR, stock INT, precio_unitario DECIMAL, descripcion VARCHAR, proveedor VARCHAR, numero_factura VARCHAR, requiere_serie BOOLEAN, costo_ultima_compra DECIMAL, costo_promedio DECIMAL, precio_venta_sin_iva DECIMAL, precio_venta_con_iva DECIMAL, margen_real_porcentaje DECIMAL, recargo_costo_porcentaje DECIMAL)
					- producto_series (id BIGINT, repuesto_id BIGINT, numero_serie VARCHAR, estado ENUM('DISPONIBLE','RESERVADO','VENDIDO','USADO_EN_ORDEN','GARANTIA'), fecha_ingreso DATETIME, fecha_salida DATETIME, proforma_detalle_id BIGINT, orden_id BIGINT, numero_factura_compra VARCHAR)
					- kardex_movimientos (id BIGINT, fecha DATETIME, producto_id BIGINT, tipo_movimiento VARCHAR, documento_referencia VARCHAR, cantidad INT, stock_anterior INT, stock_nuevo INT, costo_unitario DECIMAL, series_imeis TEXT, usuario_responsable VARCHAR, observacion VARCHAR)
					- facturas (id BIGINT, establecimiento VARCHAR, punto_emision VARCHAR, secuencial VARCHAR, numero_factura_completo VARCHAR, fecha_emision DATETIME, cliente_id BIGINT, orden_servicio_id BIGINT, proforma_id BIGINT, forma_pago_sri VARCHAR, subtotal15 DECIMAL, subtotal0 DECIMAL, total_descuento DECIMAL, valor_iva15 DECIMAL, total_factura DECIMAL, estado_factura VARCHAR, clave_acceso_sri VARCHAR, numero_autorizacion_sri VARCHAR, xml_autorizado_url VARCHAR, usuario_emisor VARCHAR, observaciones TEXT, numero_comprobante_transferencia VARCHAR, banco_origen_transferencia VARCHAR, condicion_pago VARCHAR, dias_credito INT, fecha_vencimiento DATE, monto_pagado DECIMAL, saldo_pendiente DECIMAL, estado_pago VARCHAR, series_imeis_vendidos TEXT)
					- factura_detalles (id BIGINT, factura_id BIGINT, producto_id BIGINT, codigo_producto VARCHAR, descripcion VARCHAR, cantidad INT, precio_unitario_sin_iva DECIMAL, descuento_usd DECIMAL, subtotal_sin_iva DECIMAL, valor_iva DECIMAL, total_linea DECIMAL, series_imeis_vendidos VARCHAR)
					- abonos_factura (id BIGINT, factura_id BIGINT, fecha_abono DATETIME, monto_abono DECIMAL, forma_pago_sri VARCHAR, numero_comprobante VARCHAR, usuario_registro VARCHAR, observacion VARCHAR)
					- gastos_operativos (id BIGINT, fecha DATETIME, categoria VARCHAR, descripcion VARCHAR, monto DECIMAL, metodo_pago VARCHAR, numero_comprobante VARCHAR, usuario_registro VARCHAR)
					- compra_factura (id BIGINT, proveedor VARCHAR, ruc_proveedor VARCHAR, numero_factura VARCHAR, numero_autorizacion VARCHAR, fecha_emision DATETIME, total_factura DECIMAL, usuario_registro VARCHAR, cantidad_items INT, fecha_registro DATETIME)
					- usuarios (id BIGINT, nombre VARCHAR, email VARCHAR, password VARCHAR, rol ENUM('ROLE_ADMIN','ROLE_RECEPCION','ROLE_TECNICO'), activo BOOLEAN)

					REGLAS:
					- Solo consultas SELECT, nunca INSERT/UPDATE/DELETE/DROP/ALTER/TRUNCATE.
					- Usa nombres de columnas y tablas exactamente como en el esquema anterior.
					- Limita a 50 filas maximo.
					- Si la pregunta no se puede responder con estos datos, devuelve {"sql": null}.

					PREGUNTA DEL ADMINISTRADOR:
					%s
					""".formatted(pregunta);

			Map<String, Object> bodySql = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", promptSql)
							))
					),
					"generationConfig", Map.of(
							"temperature", 0.1,
							"responseMimeType", "application/json"
					)
			);

			String responseSql = geminiRetry.postWithRetry(restClient, bodySql);

			sqlGenerado = parseSql(responseSql);
		} catch (Exception e) {
			return new AnalistaResponse(
					"No pude generar la consulta SQL. Intenta reformular la pregunta.",
					List.of(),
					null
			);
		}

		if (sqlGenerado == null || sqlGenerado.isBlank()) {
			return new AnalistaResponse(
					"No pude interpretar tu pregunta con los datos disponibles. Intenta reformularla.",
					List.of(),
					null
			);
		}

		// Validacion de seguridad
		if (!sqlSecurityValidator.esSeguro(sqlGenerado)) {
			return new AnalistaResponse(
					"La consulta generada no paso la validacion de seguridad. Intenta reformular la pregunta.",
					List.of(),
					sqlGenerado
			);
		}

		// Paso 2: Ejecutar SQL
		List<Map<String, Object>> datosCrudos;
		try {
			datosCrudos = jdbcTemplate.queryForList(sqlGenerado);
		} catch (Exception e) {
			return new AnalistaResponse(
					"La consulta generada tuvo un error de sintaxis. Intenta reformular la pregunta de otra manera.",
					List.of(),
					sqlGenerado
			);
		}

		// Paso 3: Interpretacion ejecutiva con Gemini
		try {
			String datosTexto = datosCrudos.isEmpty() ? "Sin resultados." : datosCrudos.toString();
			String promptInterp = """
					Eres un analista de negocio senior para un taller de servicio tecnico.
					El administrador hizo la siguiente pregunta: "%s"
					Se ejecuto la siguiente consulta SQL: %s
					Los resultados obtenidos fueron: %s
					Redacta una respuesta ejecutiva, directa y clara en espanol, con viñetas claras, cifras formateadas en dolares ($) y recomendaciones accionables si detectas alertas (stock critico, cuellos de botella, etc.). No incluyas la consulta SQL en la respuesta.
					""".formatted(pregunta, sqlGenerado, datosTexto);

			Map<String, Object> bodyInterp = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", promptInterp)
							))
					),
					"generationConfig", Map.of(
							"temperature", 0.3,
							"responseMimeType", "text/plain"
					)
			);

			String responseInterp = geminiRetry.postWithRetry(restClient, bodyInterp);

			String respuestaEjecutiva = parseTexto(responseInterp);
			return new AnalistaResponse(respuestaEjecutiva, datosCrudos, sqlGenerado);
		} catch (Exception e) {
			// Si falla la interpretacion, devolver los datos crudos
			return new AnalistaResponse(
					"Se obtuvieron " + datosCrudos.size() + " registros. Revisa la tabla de datos para el detalle.",
					datosCrudos,
					sqlGenerado
			);
		}
	}

	private String parseSql(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");
			JsonNode json = objectMapper.readTree(text);
			JsonNode sqlNode = json.path("sql");
			if (sqlNode.isMissingNode() || sqlNode.isNull()) {
				return null;
			}
			return sqlNode.asText("").trim();
		} catch (Exception e) {
			return null;
		}
	}

	private String parseTexto(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			return content.asText("").trim();
		} catch (Exception e) {
			return "";
		}
	}
}