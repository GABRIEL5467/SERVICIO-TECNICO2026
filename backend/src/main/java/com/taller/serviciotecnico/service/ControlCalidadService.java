package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.ControlCalidadRequest;
import com.taller.serviciotecnico.dto.ControlCalidadResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import jakarta.annotation.PostConstruct;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ControlCalidadService {

	private RestClient restClient;
	private final ObjectMapper objectMapper;
	private final GeminiRetry geminiRetry;

	@Value("${gemini.api.url:}")
	private String geminiUrl;

	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	public ControlCalidadService(ObjectMapper objectMapper, GeminiRetry geminiRetry) {
		this.objectMapper = objectMapper;
		this.geminiRetry = geminiRetry;
	}

	@PostConstruct
	public void init() {
		this.restClient = RestClient.builder()
				.baseUrl(geminiUrl)
				.defaultHeader("x-goog-api-key", geminiApiKey)
				.build();
	}

	public ControlCalidadResponse analizar(ControlCalidadRequest request) {
		List<String> repuestos = request.repuestosUsados() != null ? request.repuestosUsados() : List.of();
		StringBuilder repuestosStr = new StringBuilder();
		for (String r : repuestos) {
			repuestosStr.append("- ").append(r).append("\n");
		}
		if (repuestosStr.length() == 0) repuestosStr.append("Ninguno");

		String prompt = """
				Eres un Supervisor de Control de Calidad de un taller de servicio tecnico electronico e informatico.
				Analiza la falla original del cliente frente al trabajo realizado y los repuestos cambiados. Identifica que componentes cercanos, perifericos o pruebas de estres suelen fallar o quedar desconectados tras este tipo de intervencion.
				Genera entre 3 y 5 puntos de verificacion concretos y rapidos en "checklistVerificacion", explicando brevemente por que revisarlo ("motivoTecnico").
				Evalua "nivelRiesgoGarantia" ("ALTO" si la reparacion no parece resolver la falla original reportada por el cliente o si involucra soldadura/apertura compleja; "MEDIO" o "BAJO" segun corresponda).
				Devuelve UNICAMENTE el JSON valido sin bloques markdown con estas claves:
				1. "nivelRiesgoGarantia": string ("BAJO", "MEDIO" o "ALTO")
				2. "advertenciaPrincipal": string (1 linea directa sobre el mayor riesgo de reingreso)
				3. "checklistVerificacion": arreglo de objetos con claves "id", "puntoControl", "motivoTecnico"

				DATOS DE LA REPARACION:
				- Tipo de equipo: %s
				- Marca: %s
				- Modelo: %s
				- Falla reportada por el cliente: %s
				- Observaciones de recepcion: %s
				- Trabajo realizado: %s
				- Repuestos usados:
				%s
				""".formatted(
				request.tipoEquipo() != null ? request.tipoEquipo() : "No especificado",
				request.marca() != null ? request.marca() : "No especificada",
				request.modelo() != null ? request.modelo() : "No especificado",
				request.fallaReportada() != null ? request.fallaReportada() : "No reportada",
				request.observacionesRecepcion() != null ? request.observacionesRecepcion() : "Sin observaciones",
				request.trabajoRealizado() != null ? request.trabajoRealizado() : "No especificado",
				repuestosStr.toString()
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
			throw new RuntimeException("Error comunicando con Gemini (control calidad): " + e.getMessage(), e);
		}
	}

	private ControlCalidadResponse parseResponse(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");
			JsonNode json = objectMapper.readTree(text);

			String nivel = json.path("nivelRiesgoGarantia").asText("MEDIO");
			String advertencia = json.path("advertenciaPrincipal").asText("");

			List<ControlCalidadResponse.ItemChecklist> items = new ArrayList<>();
			JsonNode arr = json.path("checklistVerificacion");
			if (arr.isArray()) {
				for (JsonNode c : arr) {
					items.add(new ControlCalidadResponse.ItemChecklist(
							c.path("id").asText(""),
							c.path("puntoControl").asText(""),
							c.path("motivoTecnico").asText("")
					));
				}
			}
			return new ControlCalidadResponse(nivel, advertencia, items);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de Gemini (control calidad): " + e.getMessage(), e);
		}
	}
}