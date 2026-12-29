package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.VozRecepcionRequest;
import com.taller.serviciotecnico.dto.VozRecepcionResponse;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import org.springframework.stereotype.Service;

@Service
public class VozRecepcionIaService {

	private final GeminiClient geminiClient;
	private final ObjectMapper objectMapper;

	public VozRecepcionIaService(GeminiClient geminiClient, ObjectMapper objectMapper) {
		this.geminiClient = geminiClient;
		this.objectMapper = objectMapper;
	}

	/**
	 * Toma una transcripcion de voz libre (dictado) y la estructura en los campos
	 * exactos del formulario de Nueva Orden de Servicio.
	 *
	 * @param request contiene la transcripcion de texto del dictado de voz
	 * @return respuesta con clienteNombre, tipoEquipo, marca, modelo, fallaReportada,
	 *         accesoriosEntregados y observacionesFisicas
	 */
	public VozRecepcionResponse parsearOrdenVoz(VozRecepcionRequest request) {
		try {
			String prompt = """
				Eres un recepcionista experto de un taller de servicio tecnico en el Ecuador.
				Recibes una transcripcion de voz libre de un cliente describiendo su equipo y falla.
				Estructura la informacion en los campos exactos del formulario de Nueva Orden y devuelve
				SOLO un objeto JSON valido con estas claves:
				1. "clienteNombre": nombre del cliente si se menciona, si no cadena vacia
				2. "tipoEquipo": tipo de equipo (Celular, Laptop, Tablet, Computador, Consola, Otro)
				3. "marca": marca del fabricante si se menciona, si no cadena vacia
				4. "modelo": modelo del equipo si se menciona, si no cadena vacia
				5. "fallaReportada": descripcion clara de la falla reportada por el cliente
				6. "accesoriosEntregados": accesorios que el cliente entrego con el equipo (cargador, funda, etc.)
				7. "observacionesFisicas": observaciones sobre el estado fisico del equipo que el cliente mencione
				No incluyas texto adicional fuera del JSON.

				TRANSCRIPCION DE VOZ:
				%s
				""".formatted(request.transcripcionTexto() != null ? request.transcripcionTexto() : "");

			String jsonTexto = geminiClient.generarJsonDesdeTexto(prompt, 0.1);
			return parsearRespuesta(jsonTexto);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando orden por voz con IA: " + e.getMessage(), e);
		}
	}

	private VozRecepcionResponse parsearRespuesta(String jsonTexto) {
		try {
			JsonNode root = objectMapper.readTree(jsonTexto);

			String clienteNombre = safeText(root, "clienteNombre");
			String tipoEquipo = safeText(root, "tipoEquipo");
			String marca = safeText(root, "marca");
			String modelo = safeText(root, "modelo");
			String fallaReportada = safeText(root, "fallaReportada");
			String accesoriosEntregados = safeText(root, "accesoriosEntregados");
			String observacionesFisicas = safeText(root, "observacionesFisicas");

			return new VozRecepcionResponse(
					clienteNombre,
					tipoEquipo,
					marca,
					modelo,
					fallaReportada,
					accesoriosEntregados,
					observacionesFisicas
			);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de orden por voz IA: " + e.getMessage(), e);
		}
	}

	private String safeText(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		return nodo.isMissingNode() || nodo.isNull() ? "" : nodo.asText("");
	}
}
