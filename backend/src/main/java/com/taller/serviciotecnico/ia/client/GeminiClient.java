package com.taller.serviciotecnico.ia.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Component
public class GeminiClient {

	private final RestClient restClient;
	private final ObjectMapper objectMapper;

	public GeminiClient(@Value("${gemini.api.url:}") String geminiUrl,
						@Value("${gemini.api.key:}") String geminiApiKey,
						ObjectMapper objectMapper) {
		this.objectMapper = objectMapper;
		this.restClient = RestClient.builder()
				.baseUrl(geminiUrl)
				.defaultHeader("x-goog-api-key", geminiApiKey)
				.build();
	}

	/**
	 * Envía un prompt de texto + imagen a Gemini y devuelve el texto JSON crudo
	 * extraído de la respuesta.
	 *
	 * @param prompt       instrucciones para el modelo
	 * @param imagenBase64 imagen codificada en base64 (sin prefijo data:)
	 * @param mimeType     tipo MIME de la imagen (image/jpeg, image/png, etc.)
	 * @param temperatura  temperatura de generación (0.0 a 1.0)
	 * @return texto JSON crudo devuelto por Gemini
	 */
	public String generarJsonMultimodal(String prompt, String imagenBase64, String mimeType, double temperatura) {
		try {
			Map<String, Object> body = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", prompt),
									Map.of("inlineData", Map.of("mimeType", mimeType, "data", imagenBase64))
							))
					),
					"generationConfig", Map.of(
							"temperature", temperatura,
							"responseMimeType", "application/json"
					)
			);

			String responseBody = restClient.post().body(body).retrieve().body(String.class);
			return extraerTextoJson(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (multimodal): " + e.getMessage(), e);
		}
	}

	/**
	 * Envía un prompt de texto puro a Gemini y devuelve el texto JSON crudo
	 * extraído de la respuesta.
	 *
	 * @param prompt      instrucciones para el modelo
	 * @param temperatura temperatura de generación (0.0 a 1.0)
	 * @return texto JSON crudo devuelto por Gemini
	 */
	public String generarJsonDesdeTexto(String prompt, double temperatura) {
		try {
			Map<String, Object> body = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", prompt)
							))
					),
					"generationConfig", Map.of(
							"temperature", temperatura,
							"responseMimeType", "application/json"
					)
			);

			String responseBody = restClient.post().body(body).retrieve().body(String.class);
			return extraerTextoJson(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (texto): " + e.getMessage(), e);
		}
	}

	private String extraerTextoJson(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode textNode = root.path("candidates")
					.path(0)
					.path("content")
					.path("parts")
					.path(0)
					.path("text");
			return textNode.asText("");
		} catch (Exception e) {
			throw new RuntimeException("Error extrayendo JSON de respuesta Gemini: " + e.getMessage(), e);
		}
	}
}
