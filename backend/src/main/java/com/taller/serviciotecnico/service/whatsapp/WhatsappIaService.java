package com.taller.serviciotecnico.service.whatsapp;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.IaDecisionDTO;
import com.taller.serviciotecnico.dto.OrdenContextoDTO;
import com.taller.serviciotecnico.service.OllamaService;
import jakarta.annotation.PostConstruct;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class WhatsappIaService {

	private RestClient geminiRestClient;
	private RestClient groqRestClient;
	private final ObjectMapper objectMapper;
	private final OllamaService ollamaService;

	@Value("${gemini.api.url:}")
	private String geminiUrl;

	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	@Value("${groq.api.url:}")
	private String groqUrl;

	@Value("${groq.api.key:}")
	private String groqApiKey;

	@Value("${groq.model:llama-3.1-8b-instant}")
	private String groqModel;

	@Value("${ia.provider:groq}")
	private String iaProvider;

	public WhatsappIaService(ObjectMapper objectMapper, OllamaService ollamaService) {
		this.objectMapper = objectMapper;
		this.ollamaService = ollamaService;
	}

	@PostConstruct
	public void init() {
		if (geminiUrl != null && !geminiUrl.isBlank() && geminiApiKey != null && !geminiApiKey.isBlank()) {
			this.geminiRestClient = RestClient.builder()
					.baseUrl(geminiUrl)
					.defaultHeader("x-goog-api-key", geminiApiKey)
					.build();
		}
		if (groqUrl != null && !groqUrl.isBlank() && groqApiKey != null && !groqApiKey.isBlank()) {
			this.groqRestClient = RestClient.builder()
					.baseUrl(groqUrl)
					.defaultHeader("Authorization", "Bearer " + groqApiKey)
					.defaultHeader("Content-Type", "application/json")
					.build();
		}
	}

	public IaDecisionDTO procesarMensaje(String telefonoRemitente, String mensajeTexto,
			List<OrdenContextoDTO> ordenesContexto) {
		String contextoJson = contextoAJson(ordenesContexto);

		// 1. Intentar con el proveedor configurado
		if ("groq".equalsIgnoreCase(iaProvider) && groqRestClient != null) {
			try {
				return procesarConGroq(telefonoRemitente, mensajeTexto, contextoJson);
			} catch (Exception e) {
				System.err.println("[WhatsappIa] Groq falló, usando Ollama como fallback: " + e.getMessage());
			}
		} else if ("gemini".equalsIgnoreCase(iaProvider) && geminiRestClient != null) {
			try {
				return procesarConGemini(telefonoRemitente, mensajeTexto, contextoJson);
			} catch (Exception e) {
				System.err.println("[WhatsappIa] Gemini falló, usando Ollama como fallback: " + e.getMessage());
			}
		}

		// 2. Fallback a Ollama local
		return procesarConOllama(telefonoRemitente, mensajeTexto, contextoJson);
	}

	private IaDecisionDTO procesarConGroq(String telefonoRemitente, String mensajeTexto, String contextoJson) {
		String prompt = """
				Eres un asistente virtual del servicio técnico "Soporte COMSOFT" por WhatsApp.

				CONTEXTO DE ÓRDENES DEL CLIENTE (JSON):
				%s

				MENSAJE DEL CLIENTE:
				%s

				INSTRUCCIONES:
				1. Si el cliente dice "Sí, apruebo" o similar y hay una proforma pendiente en el contexto, responde con accion "APROBAR_PROFORMA" e idObjetivo = el ID numérico de la proforma (ejemplo: "17").
				2. Si no hay órdenes para este número, responde con accion "BUSCAR_POR_CEDULA" e idObjetivo vacío.
				3. En cualquier otro caso, accion "NINGUNA" e idObjetivo vacío.
				4. idObjetivo debe ser SOLO el número de ID (ej. "17"), nunca la palabra "vacío" ni texto adicional.
				5. respuestaCliente: texto amable en español para WhatsApp, máximo 2 emojis.

				Responde ÚNICAMENTE con JSON válido:
				{"accion": "NINGUNA" | "APROBAR_PROFORMA" | "BUSCAR_POR_CEDULA", "idObjetivo": "<número ID o vacío>", "respuestaCliente": "<texto>"}
				""".formatted(contextoJson, mensajeTexto);

		Map<String, Object> body = new LinkedHashMap<>();
		body.put("model", groqModel);
		body.put("messages", List.of(Map.of("role", "user", "content", prompt)));
		body.put("temperature", 0.3);
		body.put("stream", false);
		body.put("response_format", Map.of("type", "json_object"));

		String responseBody = groqRestClient.post()
				.body(body)
				.retrieve()
				.body(String.class);

		return parseGroqDecision(responseBody);
	}

	private IaDecisionDTO parseGroqDecision(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("choices").path(0).path("message").path("content");
			String text = content.asText("");

			if (text.isBlank()) {
				return decisionFallback("Gracias por escribir a Soporte COMSOFT. ¿En qué te puedo ayudar con tu orden de servicio?");
			}

			String textoLimpio = text.trim();
			if (textoLimpio.startsWith("```")) {
				textoLimpio = textoLimpio.replaceAll("^```json\\s*", "").replaceAll("```$", "").trim();
			}

			JsonNode json = objectMapper.readTree(textoLimpio);
			String accion = safeText(json, "accion");
			String idObjetivo = safeText(json, "idObjetivo");
			String respuestaCliente = safeText(json, "respuestaCliente");

			if (respuestaCliente == null || respuestaCliente.isBlank()) {
				respuestaCliente = "Gracias por escribir a Soporte COMSOFT. ¿En qué te puedo ayudar con tu orden de servicio?";
			}
			return new IaDecisionDTO(accion, idObjetivo, respuestaCliente);
		} catch (Exception e) {
			return decisionFallback("Disculpa, no pude interpretar la respuesta. Envíanos tu número de cédula o número de orden para verificarte.");
		}
	}

	private IaDecisionDTO procesarConGemini(String telefonoRemitente, String mensajeTexto, String contextoJson) {
		String prompt = """
				Eres un asistente virtual amable, empático y profesional del taller de servicio técnico "Soporte COMSOFT".

				REGLAS ESTRICTAS:
				1. Solo puedes entregar información de las órdenes incluidas en el CONTEXTO de este número telefónico. No inventes datos.
				2. Si el número no tiene órdenes registradas, pide amablemente su número de cédula o número de orden para verificarlo.
				3. Responde en español, claro y conciso. Resume el estado del equipo y el diagnóstico en lenguaje sencillo.
				4. Si hay una proforma pendiente, detalla Subtotal, IVA (15%%) y Total, e indica explícitamente:
				   "Si deseas que procedamos con la reparación, por favor responde exactamente: **Sí, apruebo**."
				5. Máximo 2 emojis en la respuesta al cliente. Usa saltos de línea para legibilidad por WhatsApp.
				6. Debes devolver SIEMPRE un objeto JSON válido con exactamente estas claves y nada más fuera del JSON:
				   {
				     "accion": "NINGUNA" | "APROBAR_PROFORMA" | "BUSCAR_POR_CEDULA",
				     "idObjetivo": "<ID de la proforma a aprobar si aplica, o cédula extraída, o vacío>",
				     "respuestaCliente": "<texto final amable para enviar por WhatsApp>"
				   }

				CONTEXTO DE ÓRDENES DEL CLIENTE (JSON):
				%s

				MENSAJE DEL CLIENTE:
				%s
				""".formatted(contextoJson, mensajeTexto);

		Map<String, Object> body = new LinkedHashMap<>();
		body.put("contents", List.of(
				Map.of("parts", List.of(Map.of("text", prompt)))
		));
		body.put("generationConfig", Map.of(
				"temperature", 0.3,
				"responseMimeType", "application/json"
		));

		String responseBody = geminiRestClient.post()
				.body(body)
				.retrieve()
				.body(String.class);

		return parseDecision(responseBody);
	}

	private IaDecisionDTO procesarConOllama(String telefonoRemitente, String mensajeTexto, String contextoJson) {
		try {
			String prompt = """
					Eres un asistente virtual del servicio técnico "Soporte COMSOFT" por WhatsApp.

					CONTEXTO DE ÓRDENES DEL CLIENTE (JSON):
					%s

					MENSAJE DEL CLIENTE:
					%s

					INSTRUCCIONES:
					1. Si el cliente dice "Sí, apruebo" o similar y hay una proforma pendiente en el contexto, responde con accion "APROBAR_PROFORMA" e idObjetivo = el ID numérico de la proforma (ejemplo: "17").
					2. Si no hay órdenes para este número, responde con accion "BUSCAR_POR_CEDULA" e idObjetivo vacío.
					3. En cualquier otro caso, accion "NINGUNA" e idObjetivo vacío.
					4. idObjetivo debe ser SOLO el número de ID (ej. "17"), nunca la palabra "vacío" ni texto adicional.
					5. respuestaCliente: texto amable en español para WhatsApp, máximo 2 emojis.

					Responde ÚNICAMENTE con JSON válido:
					{"accion": "NINGUNA" | "APROBAR_PROFORMA" | "BUSCAR_POR_CEDULA", "idObjetivo": "<número ID o vacío>", "respuestaCliente": "<texto>"}
					""".formatted(contextoJson, mensajeTexto);

			String jsonBody = new ObjectMapper().writeValueAsString(Map.of(
					"model", "phi3",
					"messages", List.of(Map.of("role", "user", "content", prompt)),
					"stream", false,
					"format", "json"
			));

			var httpClient = HttpClient.newHttpClient();
			var httpRequest = HttpRequest.newBuilder()
					.uri(URI.create("http://localhost:11434/api/chat"))
					.header("Content-Type", "application/json")
					.POST(HttpRequest.BodyPublishers.ofString(jsonBody))
					.timeout(Duration.ofSeconds(120))
					.build();

			var httpResponse = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
			var root = new ObjectMapper().readTree(httpResponse.body());
			var message = root.path("message");
			var contenido = message.path("content").asText("");

			if (contenido.isBlank()) {
				return decisionFallback("Gracias por escribir a Soporte COMSOFT. ¿En qué te puedo ayudar con tu orden de servicio?");
			}

			try {
				String textoLimpio = contenido.trim();
				if (textoLimpio.startsWith("```")) {
					textoLimpio = textoLimpio.replaceAll("^```json\\s*", "").replaceAll("```$", "").trim();
				}
				var json = new ObjectMapper().readTree(textoLimpio);
				String accion = safeText(json, "accion");
				String idObjetivo = safeText(json, "idObjetivo");
				String respuestaCliente = safeText(json, "respuestaCliente");

				if (respuestaCliente == null || respuestaCliente.isBlank()) {
					respuestaCliente = "Gracias por escribir a Soporte COMSOFT. ¿En qué te puedo ayudar con tu orden de servicio?";
				}
				return new IaDecisionDTO(accion, idObjetivo, respuestaCliente);
			} catch (Exception e) {
				return decisionFallback(contenido);
			}
		} catch (Exception e) {
			System.err.println("[WhatsappIa] Ollama también falló: " + e.getMessage());
			return decisionFallback("Disculpa, tuvimos un problema procesando tu mensaje. Por favor, envíanos tu número de cédula o número de orden para verificarte.");
		}
	}

	private IaDecisionDTO parseDecision(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");

			JsonNode json = objectMapper.readTree(text);
			String accion = safeText(json, "accion");
			String idObjetivo = safeText(json, "idObjetivo");
			String respuestaCliente = safeText(json, "respuestaCliente");

			if (respuestaCliente == null || respuestaCliente.isBlank()) {
				respuestaCliente = "Gracias por escribir a Soporte COMSOFT. ¿En qué te puedo ayudar con tu orden de servicio?";
			}
			return new IaDecisionDTO(accion, idObjetivo, respuestaCliente);
		} catch (Exception e) {
			return decisionFallback("Disculpa, no pude interpretar la respuesta. Envíanos tu número de cédula o número de orden para verificarte.");
		}
	}

	private IaDecisionDTO decisionFallback(String respuestaCliente) {
		return new IaDecisionDTO("NINGUNA", null, respuestaCliente);
	}

	private String contextoAJson(List<OrdenContextoDTO> ordenesContexto) {
		if (ordenesContexto == null || ordenesContexto.isEmpty()) {
			return "[]";
		}
		try {
			return objectMapper.writeValueAsString(ordenesContexto);
		} catch (Exception e) {
			return "[]";
		}
	}

	private String safeText(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		return nodo.isMissingNode() || nodo.isNull() ? "" : nodo.asText("");
	}
}
