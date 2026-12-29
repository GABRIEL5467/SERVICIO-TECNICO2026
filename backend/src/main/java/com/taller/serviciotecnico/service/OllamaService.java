package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.DiagnosticoIARequest;
import com.taller.serviciotecnico.dto.DiagnosticoIAResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;

@Service
public class OllamaService {

	@Value("${ollama.host:http://localhost:11434}")
	private String ollamaHost;

	@Value("${ollama.model:phi3}")
	private String ollamaModel;

	private final HttpClient httpClient = HttpClient.newHttpClient();
	private final ObjectMapper objectMapper = new ObjectMapper();

	public DiagnosticoIAResponse generarDiagnostico(DiagnosticoIARequest request) {
		String prompt = construirPrompt(request);

		try {
			String jsonBody = objectMapper.writeValueAsString(Map.of(
					"model", ollamaModel,
					"messages", List.of(Map.of("role", "user", "content", prompt)),
					"stream", false,
					"format", "json"
			));

			HttpRequest httpRequest = HttpRequest.newBuilder()
					.uri(URI.create(ollamaHost + "/api/chat"))
					.header("Content-Type", "application/json")
					.POST(HttpRequest.BodyPublishers.ofString(jsonBody))
					.timeout(java.time.Duration.ofSeconds(120))
					.build();

			HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
			String body = response.body();

			JsonNode root = objectMapper.readTree(body);
			JsonNode message = root.path("message");
			String contenido = message.path("content").asText("");

			if (contenido.isBlank()) {
				return fallback("Sin respuesta del modelo de IA.");
			}

			try {
				return parsearDiagnostico(contenido);
			} catch (Exception e) {
				return fallback(contenido);
			}
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Ollama: " + e.getMessage(), e);
		}
	}

	private DiagnosticoIAResponse parsearDiagnostico(String contenido) throws Exception {
		try {
			return objectMapper.readValue(contenido, DiagnosticoIAResponse.class);
		} catch (Exception ignored) {
			// el modelo pudo devolver el JSON como string (doble encircled)
			JsonNode root = objectMapper.readTree(contenido);
			if (root.isTextual()) {
				root = objectMapper.readTree(root.asText());
			}
			if (root.isObject()) {
				DiagnosticoIAResponse r = new DiagnosticoIAResponse();
				r.setDiagnosticoFormal(root.path("diagnosticoFormal").asText(""));
				r.setMensajeWhatsapp(root.path("mensajeWhatsapp").asText(""));
				r.setGuiaTecnico(textoGuia(root.path("guiaTecnico")));
				r.setRepuestosSugeridos(listaStrings(root.path("repuestosSugeridos")));
				if (r.getDiagnosticoFormal().isBlank() && r.getMensajeWhatsapp().isBlank()
						&& r.getGuiaTecnico().isBlank() && r.getRepuestosSugeridos().isEmpty()) {
					throw new IllegalArgumentException("JSON sin datos esperados");
				}
				return r;
			}
		}
		throw new IllegalArgumentException("Respuesta de Ollama no reconocible");
	}

	private String textoGuia(JsonNode nodo) {
		if (nodo == null || nodo.isMissingNode() || nodo.isNull()) return "";
		if (nodo.isArray()) {
			StringBuilder sb = new StringBuilder();
			for (JsonNode item : nodo) {
				if (sb.length() > 0) sb.append("\n");
				sb.append(item.asText(""));
			}
			return sb.toString();
		}
		return nodo.asText("");
	}

	private List<String> listaStrings(JsonNode nodo) {
		List<String> out = new java.util.ArrayList<>();
		if (nodo == null || !nodo.isArray()) return out;
		for (JsonNode item : nodo) out.add(item.asText(""));
		return out;
	}

	private DiagnosticoIAResponse fallback(String contenido) {
		DiagnosticoIAResponse resultado = new DiagnosticoIAResponse();
		resultado.setDiagnosticoFormal(contenido);
		resultado.setMensajeWhatsapp("Gracias por confiar en nosotros. Su orden ha sido registrada y está siendo revisada por nuestro equipo técnico.");
		resultado.setGuiaTecnico("1. Verificar equipo al recibirlo.\n2. Realizar pruebas de funcionamiento.\n3. Entregar al cliente con reporte de servicio.");
		resultado.setRepuestosSugeridos(List.of("Mantenimiento preventivo / Mano de obra"));
		return resultado;
	}

	private String construirPrompt(DiagnosticoIARequest request) {
		String equipo = request.getEquipo() != null ? request.getEquipo() : "No especificado";
		String falla = request.getFallaCliente() != null ? request.getFallaCliente() : "No reportada";
		String observaciones = request.getObservacionesRecepcion() != null ? request.getObservacionesRecepcion() : "-";
		String notas = request.getNotasTecnico() != null ? request.getNotasTecnico() : "";

		String notasSection = notas.isBlank()
				? "\nNOTAS RÁPIDAS DEL TÉCNICO: (vacías - diagnóstico preliminar basado en falla reportada por el cliente)"
				: "\nNOTAS RÁPIDAS DEL TÉCNICO: " + notas;

		return "Eres un Jefe de Taller y Asesor Técnico Senior con amplia experiencia en reparación de equipos electrónicos, informáticos y electromecánicos.\n" +
				"Tu trabajo es procesar la información de una orden de servicio técnico y devolver una respuesta estructurada, precisa y profesional.\n\n" +
				"DATOS DE LA ORDEN:\n" +
				"- Tipo y modelo de equipo: " + equipo + "\n" +
				"- Falla reportada por el cliente: " + falla + "\n" +
				"- Estado físico / observaciones de recepción: " + observaciones + notasSection + "\n\n" +
				"INSTRUCCIONES DE SALIDA:\n" +
				"Responde ÚNICAMENTE con un objeto JSON válido (sin markdown, sin comillas invertidas ```json ni texto adicional) que contenga exactamente las siguientes 4 claves:\n\n" +
				"1. \"diagnosticoFormal\": Redacta un informe técnico claro, profesional y empático dirigido al cliente final. Traduce cualquier jerga técnica de las notas del taller a un lenguaje comprensible, explicando cuál es la falla encontrada, por qué ocurre y cuál es la solución recomendada. Máximo 3 o 4 líneas. Ideal para imprimir en una proforma oficial.\n\n" +
				"2. \"mensajeWhatsapp\": Redacta un mensaje corto, amable y directo listo para enviar por WhatsApp al cliente. Debe saludar, resumir el diagnóstico de forma sencilla e invitarlo a aprobar la reparación o proforma para continuar. Usa un tono cercano pero profesional (puedes incluir máximo 2 emojis discretos).\n\n" +
				"3. \"guiaTecnico\": Lista numerada de 2 a 3 pasos técnicos concretos para el reparador sobre qué mediciones, pruebas o componentes adicionales debe verificar antes de cerrar el equipo (para evitar garantías o reingresos).\n\n" +
				"4. \"repuestosSugeridos\": Un arreglo de strings (lista) con los nombres genéricos de los repuestos o insumos que probablemente se necesiten según el diagnóstico (ejemplo: [\"Pasta térmica\", \"Pin de carga\", \"Batería\"]). Si solo requiere mano de obra o mantenimiento, devuelve [\"Mantenimiento preventivo / Mano de obra\"]\n\n" +
				"REGLAS ESTRICTAS:\n" +
				"- Nunca inventes fallas que no tengan relación con los datos proporcionados.\n" +
				"- Si las notas del técnico están vacías, basa el análisis en la falla reportada por el cliente indicando que se trata de un diagnóstico preliminar sujeto a revisión interna.\n" +
				"- Mantén un tono objetivo, honesto y enfocado en generar confianza en el cliente.";
	}
}
