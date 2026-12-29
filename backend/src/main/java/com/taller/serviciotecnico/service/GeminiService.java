package com.taller.serviciotecnico.service;

import jakarta.annotation.PostConstruct;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.AnalizarOrdenIAResponse;
import com.taller.serviciotecnico.dto.AnalizarOrdenIARequest;
import com.taller.serviciotecnico.dto.EtiquetaIARequest;
import com.taller.serviciotecnico.dto.EtiquetaIAResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

	private RestClient restClient;
	private final ObjectMapper objectMapper;
	private final GeminiRetry geminiRetry;

	@Value("${gemini.api.url:}")
	private String geminiUrl;

	@Value("${gemini.api.key:}")
	private String geminiApiKey;

	public GeminiService(ObjectMapper objectMapper, GeminiRetry geminiRetry) {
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

	public EtiquetaIAResponse leerEtiqueta(EtiquetaIARequest request) {
		try {
			String prompt = """
				Analiza la foto de la etiqueta trasera o carcasa de un equipo electronico.
				Extrae la siguiente informacion y devuelve SOLO un objeto JSON valido con estas claves:
				1. "tipoEquipo": tipo de equipo (Laptop, Impresora, Celular, Monitor, Tablet, Consola, Otro)
				2. "marca": marca del fabricante
				3. "modelo": modelo del equipo
				4. "numeroSerie": numero de serie, Service Tag, S/N o IMEI; devuelve cadena vacia si no es legible
				No incluyas texto adicional fuera del JSON.
				""";

			Map<String, Object> body = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", prompt),
									Map.of("inlineData", Map.of("mimeType", request.mimeType(), "data", request.imagenBase64()))
							))
					),
					"generationConfig", Map.of(
							"temperature", 0.1,
							"responseMimeType", "application/json"
					)
			);

			String responseBody = geminiRetry.postWithRetry(restClient, body);

			return parseEtiquetaResponse(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (leer etiqueta): " + e.getMessage(), e);
		}
	}

	public AnalizarOrdenIAResponse analizarOrden(AnalizarOrdenIARequest request) {
		try {
			String prompt = """
				Eres un Jefe de Taller experto en reparacion de equipos electronicos.
				Analiza la siguiente orden de servicio y devuelve SOLO un objeto JSON valido con estas claves:
				1. "diagnosticoFormal": redaccion profesional, clara y sin jerga compleja dirigida al cliente final (maximo 4 lineas) para imprimir en la proforma.
				2. "mensajeWhatsapp": mensaje corto, amable y directo listo para enviar por WhatsApp invitando a aprobar la proforma.
				3. "guiaTecnico": lista numerada de 2 a 3 pruebas o mediciones internas que el tecnico debe verificar antes de cerrar el equipo.
				4. "repuestosSugeridos": arreglo de strings con los nombres genericos de los repuestos o insumos probables segun la falla.
				No incluyas texto adicional fuera del JSON.

				DATOS DE LA ORDEN:
				- Equipo: %s
				- Falla reportada: %s
				- Observaciones de recepcion: %s
				- Notas del tecnico: %s
				""".formatted(
					request.equipo() != null ? request.equipo() : "No especificado",
					request.fallaReportada() != null ? request.fallaReportada() : "No reportada",
					request.observacionesRecepcion() != null ? request.observacionesRecepcion() : "-",
					request.notasTecnico() != null ? request.notasTecnico() : ""
			);

			Map<String, Object> body = Map.of(
					"contents", List.of(
							Map.of("parts", List.of(
									Map.of("text", prompt)
							))
					),
					"generationConfig", Map.of(
							"temperature", 0.3,
							"responseMimeType", "application/json"
					)
			);

			String responseBody = geminiRetry.postWithRetry(restClient, body);

			return parseAnalizarOrdenResponse(responseBody);
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Gemini (analizar orden): " + e.getMessage(), e);
		}
	}

	private EtiquetaIAResponse parseEtiquetaResponse(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");

			JsonNode json = objectMapper.readTree(text);
			return new EtiquetaIAResponse(
					safeText(json, "tipoEquipo"),
					safeText(json, "marca"),
					safeText(json, "modelo"),
					safeText(json, "numeroSerie")
			);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de Gemini (etiqueta): " + e.getMessage(), e);
		}
	}

	private AnalizarOrdenIAResponse parseAnalizarOrdenResponse(String responseBody) {
		try {
			JsonNode root = objectMapper.readTree(responseBody);
			JsonNode content = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			String text = content.asText("");

			JsonNode json = objectMapper.readTree(text);
			List<String> repuestos = objectMapper.readValue(
					json.path("repuestosSugeridos").toString(),
					objectMapper.getTypeFactory().constructCollectionType(List.class, String.class)
			);
			return new AnalizarOrdenIAResponse(
					safeText(json, "diagnosticoFormal"),
					safeText(json, "mensajeWhatsapp"),
					textoGuia(json, "guiaTecnico"),
					repuestos != null ? repuestos : List.of()
			);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de Gemini (orden): " + e.getMessage(), e);
		}
	}

	private String textoGuia(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		if (nodo.isMissingNode() || nodo.isNull()) return "";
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

	private String safeText(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		return nodo.isMissingNode() || nodo.isNull() ? "" : nodo.asText("");
	}
}
