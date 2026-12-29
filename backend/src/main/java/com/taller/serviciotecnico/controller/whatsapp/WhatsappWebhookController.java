package com.taller.serviciotecnico.controller.whatsapp;

import com.taller.serviciotecnico.dto.WebhookRequest;
import com.taller.serviciotecnico.dto.WebhookResponse;
import com.taller.serviciotecnico.dto.IaDecisionDTO;
import com.taller.serviciotecnico.dto.OrdenContextoDTO;
import com.taller.serviciotecnico.service.whatsapp.BotOrdenService;
import com.taller.serviciotecnico.service.whatsapp.WhatsappIaService;
import com.taller.serviciotecnico.service.whatsapp.WhatsappSenderService;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/webhook/whatsapp")
public class WhatsappWebhookController {

	private final BotOrdenService botOrdenService;
	private final WhatsappIaService whatsappIaService;
	private final WhatsappSenderService whatsappSenderService;

	@Value("${whatsapp.verify.token:}")
	private String verifyToken;

	public WhatsappWebhookController(BotOrdenService botOrdenService,
			WhatsappIaService whatsappIaService, WhatsappSenderService whatsappSenderService) {
		this.botOrdenService = botOrdenService;
		this.whatsappIaService = whatsappIaService;
		this.whatsappSenderService = whatsappSenderService;
	}

	/**
	 * Verificación de webhook (Meta Cloud API / Evolution).
	 * GET /api/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
	 */
	@GetMapping
	public ResponseEntity<?> verificar(
			@RequestParam(name = "hub.mode", required = false) String mode,
			@RequestParam(name = "hub.verify_token", required = false) String verifyTokenParam,
			@RequestParam(name = "hub.challenge", required = false) String challenge) {
		if ("subscribe".equals(mode) && challenge != null) {
			if (verifyToken != null && verifyToken.equals(verifyTokenParam)) {
				return ResponseEntity.ok(challenge);
			}
			return ResponseEntity.status(403).body("Token de verificación inválido");
		}
		return ResponseEntity.ok("Webhook de WhatsApp activo");
	}

	/**
	 * Recepción de mensajes entrantes.
	 * POST /api/webhook/whatsapp  { "telefonoRemitente": "...", "mensajeTexto": "..." }
	 */
	@PostMapping
	public ResponseEntity<?> recibirMensaje(@RequestBody WebhookRequest request) {
		try {
			return procesar(request);
		} catch (Exception e) {
			e.printStackTrace();
			return ResponseEntity.status(500).body(
					new WebhookResponse(false, request.getTelefonoRemitente(), "ERROR",
							"Error interno: " + e.getMessage()));
		}
	}

	private ResponseEntity<?> procesar(WebhookRequest request) {
		String telefonoRemitente = request.getTelefonoRemitente();
		String mensajeTexto = request.getMensajeTexto();

		List<OrdenContextoDTO> ordenesContexto = botOrdenService.obtenerOrdenesActivasPorTelefono(telefonoRemitente);

		IaDecisionDTO decision = whatsappIaService.procesarMensaje(telefonoRemitente, mensajeTexto, ordenesContexto);

		String accion = decision.getAccion() != null ? decision.getAccion() : "NINGUNA";

		if ("APROBAR_PROFORMA".equalsIgnoreCase(accion)) {
			try {
				// Buscar proforma pendiente en el contexto (más confiable que idObjetivo de la IA)
				Long proformaIdDesdeContexto = ordenesContexto.stream()
						.filter(OrdenContextoDTO::getProformaPendiente)
						.map(OrdenContextoDTO::getProformaId)
						.filter(id -> id != null)
						.findFirst()
						.orElse(null);

				Long proformaId = proformaIdDesdeContexto != null
						? proformaIdDesdeContexto
						: (decision.getIdObjetivo() != null && !decision.getIdObjetivo().isBlank()
								? Long.valueOf(decision.getIdObjetivo())
								: null);

				if (proformaId != null) {
					botOrdenService.aprobarProformaPorWhatsapp(proformaId, telefonoRemitente);
				} else {
					decision.setRespuestaCliente("No se encontró una proforma pendiente para aprobar.");
				}
			} catch (Exception e) {
				decision.setRespuestaCliente("Disculpa, no se pudo aprobar la proforma en este momento. "
						+ "Verifica el número de orden e intenta de nuevo. (" + e.getMessage() + ")");
			}
		}

		// Enviar respuesta al cliente por WhatsApp (si el remitente tiene formato de número)
		String telefonoDestino = normalizarParaEnvio(telefonoRemitente);
		if (telefonoDestino != null && !telefonoDestino.isEmpty()) {
			try {
				whatsappSenderService.enviarMensaje(telefonoDestino, decision.getRespuestaCliente());
			} catch (Exception e) {
				System.err.println("[WhatsappWebhook] No se pudo enviar el mensaje por WhatsApp: " + e.getMessage());
			}
		}

		WebhookResponse response = new WebhookResponse(true, telefonoRemitente, accion,
				decision.getRespuestaCliente());
		return ResponseEntity.ok(response);
	}

	private String normalizarParaEnvio(String telefono) {
		if (telefono == null) {
			return null;
		}
		String digitos = telefono.replaceAll("[^0-9]", "");
		if (digitos.isEmpty()) {
			return null;
		}
		if (digitos.startsWith("0")) {
			return "593" + digitos.substring(1);
		}
		return digitos;
	}
}
