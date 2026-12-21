package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.DiagnosticoIARequest;
import com.taller.serviciotecnico.dto.DiagnosticoIAResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

@Service
public class OllamaService {

	@Value("${ollama.host:http://localhost:11434}")
	private String ollamaHost;

	@Value("${ollama.model:phi3}")
	private String ollamaModel;

	private final HttpClient httpClient = HttpClient.newHttpClient();

	public DiagnosticoIAResponse generarDiagnostico(DiagnosticoIARequest request) {
		String prompt = construirPrompt(request);

		String jsonBody = """
				{
				  "model": "%s",
				  "messages": [
					{
					  "role": "user",
					  "content": "%s"
					}
				  ],
				  "stream": false,
				  "format": "json"
				}
				""".formatted(ollamaModel, escaparJson(prompt));

		HttpRequest httpRequest = HttpRequest.newBuilder()
				.uri(URI.create(ollamaHost + "/api/chat"))
				.header("Content-Type", "application/json")
				.POST(HttpRequest.BodyPublishers.ofString(jsonBody))
				.timeout(java.time.Duration.ofSeconds(120))
				.build();

		try {
			HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
			String body = response.body();

			DiagnosticoIAResponse resultado = new DiagnosticoIAResponse();
			String contenido = extraerContenidoRespuesta(body);

			// Intentar parsear el JSON devuelto por el modelo
			try {
				resultado = parsearJsonDiagnostico(contenido);
			} catch (Exception e) {
				// Si no es JSON válido, envolvemos el texto en diagnosticoFormal
				resultado.setDiagnosticoFormal(contenido);
				resultado.setMensajeWhatsapp("Gracias por confiar en nosotros. Su orden ha sido registrada y está siendo revisada por nuestro equipo técnico.");
				resultado.setGuiaTecnico("1. Verificar equipo al recibirlo.\n2. Realizar pruebas de funcionamiento.\n3. Entregar al cliente con reporte de servicio.");
				resultado.setRepuestosSugeridos(java.util.List.of("Mantenimiento preventivo / Mano de obra"));
			}

			return resultado;
		} catch (Exception e) {
			throw new RuntimeException("Error comunicando con Ollama: " + e.getMessage(), e);
		}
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

	private String extraerContenidoRespuesta(String body) {
		// Ollama devuelve: {"model":"...","created_at":"...","message":{"role":"assistant","content":"..."},"done":true}
		int start = body.indexOf("\"content\"");
		if (start < 0) return body;
		start = body.indexOf(':', start);
		if (start < 0) return body;
		start++;
		while (start < body.length() && (body.charAt(start) == ' ' || body.charAt(start) == '\n' || body.charAt(start) == '\r' || body.charAt(start) == '"')) {
			if (body.charAt(start) == '"') {
				start++;
				break;
			}
			start++;
		}
		int end = body.lastIndexOf('"');
		if (end <= start) return body;
		return body.substring(start, end);
	}

	private DiagnosticoIAResponse parsearJsonDiagnostico(String json) {
		DiagnosticoIAResponse r = new DiagnosticoIAResponse();

		r.setDiagnosticoFormal(extraerCampo(json, "diagnosticoFormal"));
		r.setMensajeWhatsapp(extraerCampo(json, "mensajeWhatsapp"));
		r.setGuiaTecnico(extraerCampo(json, "guiaTecnico"));
		r.setRepuestosSugeridos(extraerArreglo(json, "repuestosSugeridos"));

		return r;
	}

	private String extraerCampo(String json, String campo) {
		String clave = "\"" + campo + "\"";
		int idx = json.indexOf(clave);
		if (idx < 0) return "";
		int dosPuntos = json.indexOf(':', idx);
		if (dosPuntos < 0) return "";
		int i = dosPuntos + 1;
		while (i < json.length() && (json.charAt(i) == ' ' || json.charAt(i) == '\n' || json.charAt(i) == '\r' || json.charAt(i) == '\t' || json.charAt(i) == '"')) {
			if (json.charAt(i) == '"') {
				i++;
				break;
			}
			i++;
		}
		int fin = i;
		int nivel = 0;
		boolean enString = false;
		for (; i < json.length(); i++) {
			char c = json.charAt(i);
			if (enString) {
				if (c == '\\') { i++; continue; }
				if (c == '"') enString = false;
			} else {
				if (c == '"') enString = true;
				else if (c == '{' || c == '[') nivel++;
				else if (c == '}' || c == ']') { if (--nivel < 0) break; }
				else if (c == ',' && nivel == 0) break;
			}
			fin = i + 1;
		}
		String valor = json.substring(i, fin).trim();
		if (valor.startsWith("\"") && valor.endsWith("\"")) {
			valor = valor.substring(1, valor.length() - 1);
		}
		return valor.replace("\\n", "\n").replace("\\\"", "\"");
	}

	private java.util.List<String> extraerArreglo(String json, String campo) {
		java.util.List<String> lista = new java.util.ArrayList<>();
		String clave = "\"" + campo + "\"";
		int idx = json.indexOf(clave);
		if (idx < 0) return lista;
		int corchete = json.indexOf('[', idx);
		if (corchete < 0) return lista;
		int fin = json.indexOf(']', corchete);
		if (fin < 0) return lista;
		String interior = json.substring(corchete + 1, fin);
		String[] partes = interior.split(",");
		for (String p : partes) {
			String item = p.trim();
			if (item.startsWith("\"") && item.endsWith("\"")) {
				item = item.substring(1, item.length() - 1);
			}
			if (!item.isBlank()) {
				lista.add(item.replace("\\\"", "\""));
			}
		}
		return lista;
	}

	private String escaparJson(String texto) {
		return texto.replace("\\", "\\\\")
				.replace("\"", "\\\"")
				.replace("\n", "\\n")
				.replace("\r", "\\r")
				.replace("\t", "\\t");
	}
}
