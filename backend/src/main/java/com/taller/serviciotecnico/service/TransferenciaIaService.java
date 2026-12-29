package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.TransferenciaIaRequest;
import com.taller.serviciotecnico.dto.TransferenciaIaResponse;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class TransferenciaIaService {

	private final GeminiClient geminiClient;
	private final ObjectMapper objectMapper;

	public TransferenciaIaService(GeminiClient geminiClient, ObjectMapper objectMapper) {
		this.geminiClient = geminiClient;
		this.objectMapper = objectMapper;
	}

	/**
	 * Analiza una imagen de comprobante de transferencia bancaria de Ecuador y
	 * extrae los campos relevantes para validación en mostrador/caja.
	 *
	 * @param request contiene la imagen en base64, el tipo MIME y el monto esperado
	 * @return respuesta con banco, comprobante, monto, fecha, beneficiario y alertas
	 */
	public TransferenciaIaResponse validarTransferencia(TransferenciaIaRequest request) {
		try {
			String prompt = """
				Eres un experto en documentos bancarios del Ecuador. Analiza la imagen de un comprobante
				de transferencia bancaria y devuelve SOLO un objeto JSON valido con estas claves:
				1. "bancoOrigen": nombre del banco emisor (ej. "Banco Pichincha", "Banco Guayaquil",
				   "Produbanco", "Banco del Pacifico", "JEP", "DeUna", "Cooperativa", etc.)
				2. "numeroComprobante": referencia, secuencial o codigo unico del comprobante
				3. "montoTransferido": monto numerico en dólares (BigDecimal, sin simbolo $)
				4. "fechaHoraComprobante": fecha y hora del comprobante en texto o ISO
				5. "beneficiarioDetectado": nombre o cuenta del beneficiario si aparece, si no cadena vacia
				6. "alertasValidacion": arreglo de strings con advertencias (si hay)
				No incluyas texto adicional fuera del JSON.

				MONTO ESPERADO PARA VALIDACION: %s
				""".formatted(request.montoEsperado() != null ? request.montoEsperado() : "no especificado");

			String jsonTexto = geminiClient.generarJsonMultimodal(
					prompt,
					request.imagenBase64(),
					request.mimeType(),
					0.1
			);

			return parsearRespuesta(jsonTexto);
		} catch (Exception e) {
			throw new RuntimeException("Error validando transferencia con IA: " + e.getMessage(), e);
		}
	}

	private TransferenciaIaResponse parsearRespuesta(String jsonTexto) {
		try {
			JsonNode root = objectMapper.readTree(jsonTexto);

			String bancoOrigen = safeText(root, "bancoOrigen");
			String numeroComprobante = safeText(root, "numeroComprobante");
			BigDecimal montoTransferido = null;
			JsonNode montoNode = root.path("montoTransferido");
			if (!montoNode.isMissingNode() && !montoNode.isNull()) {
				montoTransferido = new BigDecimal(montoNode.asText());
			}
			String fechaHoraComprobante = safeText(root, "fechaHoraComprobante");
			String beneficiarioDetectado = safeText(root, "beneficiarioDetectado");
			List<String> alertasValidacion = extraerLista(root, "alertasValidacion");

			return new TransferenciaIaResponse(
					bancoOrigen,
					numeroComprobante,
					montoTransferido,
					fechaHoraComprobante,
					beneficiarioDetectado,
					alertasValidacion
			);
		} catch (Exception e) {
			throw new RuntimeException("Error parseando respuesta de transferencia IA: " + e.getMessage(), e);
		}
	}

	private String safeText(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		return nodo.isMissingNode() || nodo.isNull() ? "" : nodo.asText("");
	}

	private List<String> extraerLista(JsonNode json, String campo) {
		JsonNode nodo = json.path(campo);
		if (nodo.isMissingNode() || nodo.isNull() || !nodo.isArray()) {
			return List.of();
		}
		try {
			return objectMapper.readValue(
					nodo.toString(),
					objectMapper.getTypeFactory().constructCollectionType(List.class, String.class)
			);
		} catch (Exception e) {
			return List.of();
		}
	}
}
