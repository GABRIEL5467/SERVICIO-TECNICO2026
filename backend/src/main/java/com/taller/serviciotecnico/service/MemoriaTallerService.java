package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.AntecedenteRequest;
import com.taller.serviciotecnico.dto.AntecedenteResponse;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import jakarta.annotation.PostConstruct;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class MemoriaTallerService {

	private RestClient restClient;
	private final ObjectMapper objectMapper;
	private final OrdenServicioRepository ordenServicioRepository;
	private final GeminiRetry geminiRetry;

	@Value("${gemini.api.url:}")
	private String geminiUrl;

	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	public MemoriaTallerService(ObjectMapper objectMapper, OrdenServicioRepository ordenServicioRepository,
			GeminiRetry geminiRetry) {
		this.objectMapper = objectMapper;
		this.ordenServicioRepository = ordenServicioRepository;
		this.geminiRetry = geminiRetry;
	}

	@PostConstruct
	public void init() {
		this.restClient = RestClient.builder()
				.baseUrl(geminiUrl)
				.defaultHeader("x-goog-api-key", geminiApiKey)
				.build();
	}

	public AntecedenteResponse buscarAntecedentes(AntecedenteRequest request) {
		List<OrdenServicio> candidatos = ordenServicioRepository.findAntecedentesSimilares(
				request.ordenId(),
				request.marca(),
				request.modelo(),
				request.fallaActual());

		if (candidatos == null || candidatos.isEmpty()) {
			return new AntecedenteResponse(false, "", List.of());
		}

		DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
		StringBuilder historial = new StringBuilder();
		for (OrdenServicio o : candidatos) {
			historial.append("- Orden #").append(o.getId())
					.append(" | Fecha: ").append(o.getFechaCreacion() != null ? o.getFechaCreacion().format(fmt) : "N/A")
					.append(" | Equipo: ").append(o.getEquipoTipo() != null ? o.getEquipoTipo() : "")
					.append(" ").append(o.getEquipoMarca() != null ? o.getEquipoMarca() : "")
					.append(" ").append(o.getEquipoModelo() != null ? o.getEquipoModelo() : "")
					.append(" | Falla reportada: ").append(o.getDescripcion() != null ? o.getDescripcion() : "")
					.append(" | Diagnostico/Solucion: ").append(o.getObservaciones() != null ? o.getObservaciones() : "")
					.append(" | Repuestos: ");
			if (o.getOrdenRepuestos() != null && !o.getOrdenRepuestos().isEmpty()) {
				o.getOrdenRepuestos().forEach(or -> {
					if (or.getRepuesto() != null) {
						historial.append(or.getRepuesto().getNombre()).append(" x").append(or.getCantidad()).append("; ");
					}
				});
			} else {
				historial.append("Ninguno");
			}
			historial.append("\n");
		}

		String prompt = """
				Eres un Jefe de Taller Senior analizando el historial interno de reparaciones.
				Compara la falla actual con los casos pasados del historial. Marca "hayCoincidencias": true UNICAMENTE si existe una similitud tecnica real y util que ayude al tecnico a resolver la falla actual; de lo contrario devuelve false.
				Redacta "resumenAlerta" en maximo 2 lineas directas indicando que paso antes y como se resolvio (ej: "Este modelo ingreso en septiembre (Orden #104) por una falla identica; se soluciono reemplazando el sensor X").
				Lista hasta 3 coincidencias en "casosRelacionados" indicando "nivelSimilitud" ("Alta" o "Media").
				Devuelve SOLO un objeto JSON valido con estas claves:
				1. "hayCoincidencias": boolean
				2. "resumenAlerta": string
				3. "casosRelacionados": arreglo de objetos con claves "numeroOrden", "fecha", "fallaPasada", "solucionAplicada", "nivelSimilitud"
				No incluyas texto adicional fuera del JSON.

				ORDEN ACTUAL:
				- Tipo de equipo: %s
				- Marca: %s
				- Modelo: %s
				- Falla reportada: %s

				HISTORIAL DE ORDENES CERRADAS SIMILARES:
				%s
				""".formatted(
				request.tipoEquipo() != null ? request.tipoEquipo() : "No especificado",
				request.marca() != null ? request.marca() : "No especificada",
				request.modelo() != null ? request.modelo() : "No especificado",
				request.fallaActual() != null ? request.fallaActual() : "No reportada",
				historial.toString()
		);

		try {
			Map<String, Object> body = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", prompt)
							))
					),
					"generationConfig", Map.of(
							"temperature", 0.2,
							"responseMimeType", "application/json"
					)
			);

			String responseBody = geminiRetry.postWithRetry(restClient, body);

			return parseResponse(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (memoria taller): " + e.getMessage(), e);
		}
	}

	private AntecedenteResponse parseResponse(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");
			JsonNode json = objectMapper.readTree(text);

			boolean hayCoincidencias = json.path("hayCoincidencias").asBoolean(false);
			String resumenAlerta = json.path("resumenAlerta").asText("");

			List<AntecedenteResponse.CasoRelacionado> casos = new java.util.ArrayList<>();
			JsonNode casosNode = json.path("casosRelacionados");
			if (casosNode.isArray()) {
				for (JsonNode c : casosNode) {
					casos.add(new AntecedenteResponse.CasoRelacionado(
							c.path("numeroOrden").asText(""),
							c.path("fecha").asText(""),
							c.path("fallaPasada").asText(""),
							c.path("solucionAplicada").asText(""),
							c.path("nivelSimilitud").asText("")
					));
				}
			}

			return new AntecedenteResponse(hayCoincidencias, resumenAlerta, casos);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de Gemini (memoria taller): " + e.getMessage(), e);
		}
	}
}