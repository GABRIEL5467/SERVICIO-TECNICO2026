package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.GarantiaIaRequest;
import com.taller.serviciotecnico.dto.GarantiaIaResponse;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import com.taller.serviciotecnico.repository.CompraFacturaRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class GarantiaIaService {

	private static final int DIAS_GARANTIA = 30;

	private final GeminiClient geminiClient;
	private final ObjectMapper objectMapper;
	private final ProductoSerieRepository productoSerieRepository;
	private final FacturaRepository facturaRepository;
	private final CompraFacturaRepository compraFacturaRepository;
	private final OrdenServicioRepository ordenServicioRepository;

	public GarantiaIaService(GeminiClient geminiClient, ObjectMapper objectMapper,
							ProductoSerieRepository productoSerieRepository,
							FacturaRepository facturaRepository,
							CompraFacturaRepository compraFacturaRepository,
							OrdenServicioRepository ordenServicioRepository) {
		this.geminiClient = geminiClient;
		this.objectMapper = objectMapper;
		this.productoSerieRepository = productoSerieRepository;
		this.facturaRepository = facturaRepository;
		this.compraFacturaRepository = compraFacturaRepository;
		this.ordenServicioRepository = ordenServicioRepository;
	}

	/**
	 * Evalúa si una unidad (IMEI/Serie) está dentro de la garantía de 30 días calendario
	 * y devuelve un veredicto sugerido con análisis técnico-legal y trazabilidad completa.
	 *
	 * @param request contiene numeroSerieImei y fallaReclamada
	 * @return respuesta con veredicto, días transcurridos, análisis y historial de trazabilidad
	 */
	public GarantiaIaResponse evaluarGarantia(GarantiaIaRequest request) {
		String numeroSerie = request.numeroSerieImei() != null ? request.numeroSerieImei().trim() : "";
		String fallaReclamada = request.fallaReclamada() != null ? request.fallaReclamada() : "";

		ProductoSerie serie = productoSerieRepository.findByNumeroSerieIgnoreCase(numeroSerie)
				.orElse(null);

		if (serie == null) {
			return new GarantiaIaResponse(
					false,
					numeroSerie,
					null,
					null,
					"NO_ENCONTRADO",
					"No se encontró el IMEI/Serie " + numeroSerie + " en el inventario del taller.",
					List.of()
			);
		}

		List<GarantiaIaResponse.EventoTrazabilidad> historial = new ArrayList<>();

		// Evento de ingreso al inventario
		historial.add(new GarantiaIaResponse.EventoTrazabilidad(
				fmt(serie.getFechaIngreso()),
				"INGRESO_INVENTARIO",
				"Unidad registrada en inventario del taller",
				"ProductoSerie #" + serie.getId()
		));

		// Buscar factura de venta donde se vendió esta serie
		List<Factura> facturasVenta = facturaRepository.findBySerieImei(numeroSerie);
		Factura facturaVenta = facturasVenta.isEmpty() ? null : facturasVenta.get(0);

		LocalDateTime fechaVenta = null;
		if (facturaVenta != null) {
			fechaVenta = facturaVenta.getFechaEmision();
			historial.add(new GarantiaIaResponse.EventoTrazabilidad(
					fmt(fechaVenta),
					"VENTA_A_CLIENTE",
					"Vendida en factura " + facturaVenta.getNumeroFacturaCompleto(),
					"Factura " + facturaVenta.getId()
			));
		}
		if (fechaVenta == null && serie.getFechaSalida() != null) {
			fechaVenta = serie.getFechaSalida();
			historial.add(new GarantiaIaResponse.EventoTrazabilidad(
					fmt(fechaVenta),
					"VENTA_A_CLIENTE",
					"Vendida (fecha de salida de inventario)",
					"ProductoSerie #" + serie.getId()
			));
		}

		// Buscar orden de servicio asociada a la serie
		if (serie.getOrdenServicio() != null) {
			OrdenServicio orden = serie.getOrdenServicio();
			historial.add(new GarantiaIaResponse.EventoTrazabilidad(
					fmt(orden.getFechaCreacion()),
					"ORDEN_SERVICIO",
					"Orden de servicio: " + orden.getDescripcion() + " - Estado: " + orden.getEstado(),
					"Orden #" + orden.getId()
			));
		}

		// Buscar compra al proveedor (numeroFacturaCompra en la serie)
		if (serie.getNumeroFacturaCompra() != null) {
			compraFacturaRepository.findByRucProveedorAndNumeroFactura("", serie.getNumeroFacturaCompra());
			historial.add(new GarantiaIaResponse.EventoTrazabilidad(
					"N/A",
					"COMPRA_PROVEEDOR",
					"Factura de compra del proveedor: " + serie.getNumeroFacturaCompra(),
					"CompraFactura"
			));
		}

		// Calcular días transcurridos desde la venta
		Integer diasTranscurridos = null;
		Boolean dentroDePlazo = null;
		if (fechaVenta != null) {
			diasTranscurridos = (int) ChronoUnit.DAYS.between(fechaVenta, LocalDateTime.now());
			dentroDePlazo = diasTranscurridos <= DIAS_GARANTIA;
		}

		String veredicto = determinarVeredicto(serie, dentroDePlazo, diasTranscurridos);
		String analisis = generarAnalisisTecnicoLegal(serie, fallaReclamada, veredicto, diasTranscurridos, dentroDePlazo);

		return new GarantiaIaResponse(
				true,
				numeroSerie,
				diasTranscurridos,
				dentroDePlazo,
				veredicto,
				analisis,
				historial
		);
	}

	private String determinarVeredicto(ProductoSerie serie, Boolean dentroDePlazo, Integer diasTranscurridos) {
		if (dentroDePlazo == null) {
			return "REVISAR_FISICO";
		}
		if (!dentroDePlazo) {
			return "FUERA_DE_PLAZO";
		}
		if (serie.getEstado() == EstadoProductoSerie.GARANTIA) {
			return "REVISAR_FISICO";
		}
		return "CUBRE_GARANTIA";
	}

	private String generarAnalisisTecnicoLegal(ProductoSerie serie, String fallaReclamada,
											  String veredicto, Integer diasTranscurridos, Boolean dentroDePlazo) {
		try {
			String estadoSerie = serie.getEstado() != null ? serie.getEstado().name() : "DESCONOCIDO";

			String prompt = """
				Eres un experto en garantías y protección al consumidor en el Ecuador.
				Evalúa si una unidad de un taller de servicio técnico cubre garantía según la ley ecuatoriana.

				DATOS DE LA UNIDAD:
				- IMEI/Serie: %s
				- Estado actual: %s
				- Días transcurridos desde la venta: %s
				- ¿Está dentro de los 30 días de garantía?: %s
				- Falla reclamada por el cliente: %s

				DEVUELVE SOLO UN OBJETO JSON VALIDO con estas claves:
				1. "veredictoSugerido": "CUBRE_GARANTIA", "REVISAR_FISICO" o "FUERA_DE_PLAZO"
				2. "analisisTecnicoLegal": explicación clara y detallada para el mostrador en español, máxima 3 párrafos,
				   mencionando los 30 días calendario de garantía, el estado de la unidad y la falla reclamada
				3. "recomendacion": acción concreta para el asesor de mostrador

				No incluyas texto adicional fuera del JSON.
				""".formatted(
					numeroSerie(serie),
					estadoSerie,
					diasTranscurridos != null ? diasTranscurridos : "N/A",
					dentroDePlazo != null ? dentroDePlazo : "N/A",
					fallaReclamada
				);

			String jsonTexto = geminiClient.generarJsonDesdeTexto(prompt, 0.3);
			JsonNode root = objectMapper.readTree(jsonTexto);
			String veredictoJson = safeText(root, "veredictoSugerido");
			String analisisJson = safeText(root, "analisisTecnicoLegal");

			if (veredictoJson != null && !veredictoJson.isBlank()) {
				return analisisJson != null && !analisisJson.isBlank() ? analisisJson : analisisDefault(veredicto, diasTranscurridos, dentroDePlazo);
			}
			return analisisDefault(veredicto, diasTranscurridos, dentroDePlazo);
		} catch (Exception e) {
			return analisisDefault(veredicto, diasTranscurridos, dentroDePlazo);
		}
	}

	private String numeroSerie(ProductoSerie serie) {
		return serie.getNumeroSerie() != null ? serie.getNumeroSerie() : "N/A";
	}

	private String analisisDefault(String veredicto, Integer diasTranscurridos, Boolean dentroDePlazo) {
		StringBuilder sb = new StringBuilder();
		sb.append("Análisis de garantía para IMEI/Serie. ");
		if (dentroDePlazo != null && dentroDePlazo) {
			sb.append("La unidad está dentro de los 30 días calendario de garantía (");
			sb.append(diasTranscurridos != null ? diasTranscurridos : "N/A").append(" días transcurridos). ");
			sb.append("Veredicto: ").append(veredicto).append(". ");
			sb.append("Se recomienda proceder con la reparación bajo garantía según los términos aplicables.");
		} else {
			sb.append("La unidad está fuera del plazo de garantía de 30 días calendario ");
			sb.append("(días transcurridos: ").append(diasTranscurridos != null ? diasTranscurridos : "N/A").append("). ");
			sb.append("Veredicto: ").append(veredicto).append(". ");
			sb.append("Se recomienda cotizar la reparación como servicio pagado.");
		}
		return sb.toString();
	}

	private String fmt(java.time.LocalDateTime dt) {
		return dt == null ? "N/A" : dt.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
	}

	private String safeText(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		return nodo.isMissingNode() || nodo.isNull() ? "" : nodo.asText("");
	}
}
