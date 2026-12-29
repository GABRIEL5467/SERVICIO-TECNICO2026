package com.taller.serviciotecnico.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.dto.CobranzaIaRequest;
import com.taller.serviciotecnico.dto.CobranzaIaResponse;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import java.util.Objects;

@Service
public class CobranzaIaService {

	private static final BigDecimal LIMITE_RIESGO_ALTO = new BigDecimal("500.00");
	private static final BigDecimal LIMITE_RIESGO_MEDIO = new BigDecimal("200.00");

	private final GeminiClient geminiClient;
	private final ObjectMapper objectMapper;
	private final ClienteRepository clienteRepository;
	private final FacturaRepository facturaRepository;

	public CobranzaIaService(GeminiClient geminiClient, ObjectMapper objectMapper,
							ClienteRepository clienteRepository, FacturaRepository facturaRepository) {
		this.geminiClient = geminiClient;
		this.objectMapper = objectMapper;
		this.clienteRepository = clienteRepository;
		this.facturaRepository = facturaRepository;
	}

	/**
	 * Genera mensajes de cobranza empática para un cliente basado en su historial
	 * de facturas pendientes y vencidas.
	 *
	 * @param request contiene el clienteId
	 * @return respuesta con nivel de riesgo, mensajes preventivo y formal, y lista de facturas
	 */
	public CobranzaIaResponse generarMensajesCobranza(CobranzaIaRequest request) {
		Cliente cliente = clienteRepository.findById(request.clienteId())
				.orElseThrow(() -> new IllegalArgumentException("Cliente no encontrado: " + request.clienteId()));

		List<Factura> facturas = facturaRepository.findByClienteIdNotAnuladas(cliente.getId());

		List<CobranzaIaResponse.FacturaPendienteDto> facturasDto = facturas.stream()
				.map(f -> {
					Integer diasVencida = null;
					if (f.getFechaEmision() != null) {
						diasVencida = (int) ChronoUnit.DAYS.between(f.getFechaEmision(), LocalDateTime.now());
					}
					return new CobranzaIaResponse.FacturaPendienteDto(
							f.getId(),
							f.getNumeroFacturaCompleto(),
							f.getFechaEmision(),
							f.getTotalFactura(),
							f.getEstadoFactura(),
							diasVencida
					);
				})
				.collect(Collectors.toList());

		BigDecimal totalPendiente = facturasDto.stream()
				.map(CobranzaIaResponse.FacturaPendienteDto::totalFactura)
				.filter(Objects::nonNull)
				.reduce(BigDecimal.ZERO, BigDecimal::add);

		Integer facturasVencidas = (int) facturasDto.stream()
				.filter(f -> f.diasVencida() != null && f.diasVencida() > 30)
				.count();

		Integer diasMoraMaximos = facturasDto.stream()
				.map(CobranzaIaResponse.FacturaPendienteDto::diasVencida)
				.filter(d -> d != null && d > 0)
				.mapToInt(Integer::intValue)
				.max()
				.orElse(0);

		String nivelRiesgo = calcularNivelRiesgo(totalPendiente, facturasVencidas, diasMoraMaximos);

		String mensajePreventivo = generarMensajePreventivo(cliente, facturasDto, totalPendiente);
		String mensajeFormalVencido = generarMensajeFormalVencido(cliente, facturasDto, totalPendiente);

		return new CobranzaIaResponse(
				cliente.getId(),
				cliente.getNombre(),
				cliente.getTelefono(),
				totalPendiente,
				facturasDto.size(),
				facturasVencidas,
				diasMoraMaximos,
				nivelRiesgo,
				mensajePreventivo,
				mensajeFormalVencido,
				facturasDto
		);
	}

	private String calcularNivelRiesgo(BigDecimal totalPendiente, Integer facturasVencidas, Integer diasMoraMaximos) {
		int score = 0;
		if (totalPendiente != null && totalPendiente.compareTo(LIMITE_RIESGO_ALTO) > 0) score += 3;
		else if (totalPendiente != null && totalPendiente.compareTo(LIMITE_RIESGO_MEDIO) > 0) score += 2;
		else if (totalPendiente != null && totalPendiente.compareTo(BigDecimal.ZERO) > 0) score += 1;

		if (facturasVencidas != null && facturasVencidas >= 3) score += 3;
		else if (facturasVencidas != null && facturasVencidas >= 1) score += 2;

		if (diasMoraMaximos != null && diasMoraMaximos > 90) score += 3;
		else if (diasMoraMaximos != null && diasMoraMaximos > 30) score += 2;
		else if (diasMoraMaximos != null && diasMoraMaximos > 0) score += 1;

		if (score >= 6) return "ALTO";
		if (score >= 3) return "MEDIO";
		return "BAJO";
	}

	private String generarMensajePreventivo(Cliente cliente, List<CobranzaIaResponse.FacturaPendienteDto> facturas,
											BigDecimal totalPendiente) {
		try {
			String facturasTexto = facturas.stream()
					.map(f -> "- " + f.numeroFacturaCompleto() + " del " + (f.fechaEmision() != null ? f.fechaEmision().toLocalDate() : "N/A")
							+ " por $" + (f.totalFactura() != null ? f.totalFactura() : "0.00"))
					.collect(Collectors.joining("\n"));

			String prompt = """
				Eres un experto en cobranza empática para un taller de servicio técnico en el Ecuador.
				Redacta un mensaje de WhatsApp amable, cercano y preventivo para recordarle a un cliente
				que tiene facturas pendientes de pago. El tono debe ser servicial, no agresivo.

				CLIENTE: %s
				TELÉFONO: %s
				TOTAL PENDIENTE: $%s
				FACTURAS PENDIENTES:
				%s

				El mensaje debe:
				1. Saludar cordialmente por el nombre del cliente
				2. Recordarle amablemente las facturas pendientes con sus números y montos
				3. Mencionar el total pendiente en dólares
				4. Invitar a ponerse al día antes de que generen intereses o afecten su historial
				5. Ofrecer apoyo si tiene alguna dificultad con el pago
				6. Despedirse profesionalmente
				7. Máximo 200 palabras
				8. No incluir saludos tipo "Estimado cliente", usar el nombre directamente
				9. Incluir emojis moderados (📝, 💳, 😊)
				10. Devolver SOLO el texto del mensaje, sin comillas ni formato adicional

				No incluyas texto adicional fuera del mensaje.
				""".formatted(
					cliente.getNombre(),
					cliente.getTelefono() != null ? cliente.getTelefono() : "No registrado",
					totalPendiente != null ? totalPendiente : BigDecimal.ZERO,
					facturasTexto
				);

			return geminiClient.generarJsonDesdeTexto(prompt, 0.3);
		} catch (Exception e) {
			return "Hola " + cliente.getNombre() + ", te recordamos amablemente que tienes facturas pendientes en nuestro taller. "
					+ "Total pendiente: $" + (totalPendiente != null ? totalPendiente : "0.00")
				+ ". Quedamos atentos para regularizar. ¡Gracias!";
		}
	}

	private String generarMensajeFormalVencido(Cliente cliente, List<CobranzaIaResponse.FacturaPendienteDto> facturas,
											  BigDecimal totalPendiente) {
		try {
			String facturasVencidasTexto = facturas.stream()
					.filter(f -> f.diasVencida() != null && f.diasVencida() > 30)
					.map(f -> "- Factura " + f.numeroFacturaCompleto() + " vencida hace " + f.diasVencida() + " días"
							+ " por $" + (f.totalFactura() != null ? f.totalFactura() : "0.00"))
					.collect(Collectors.joining("\n"));

			if (facturasVencidasTexto.isBlank()) {
				facturasVencidasTexto = facturas.stream()
						.map(f -> "- Factura " + f.numeroFacturaCompleto() + " pendiente por $"
								+ (f.totalFactura() != null ? f.totalFactura() : "0.00"))
						.collect(Collectors.joining("\n"));
			}

			String prompt = """
				Eres un experto en cobranza formal para un taller de servicio técnico en el Ecuador.
				Redacta un mensaje de WhatsApp profesional y firme para un cliente con facturas vencidas.
				El tono debe ser respetuoso pero claro sobre la obligación de pago.

				CLIENTE: %s
				TOTAL PENDIENTE: $%s
				FACTURAS VENCIDAS/PENDIENTES:
				%s

				El mensaje debe:
				1. Saludar por el nombre del cliente
				2. Informar claramente que tiene facturas vencidas
				3. Detallar cada factura vencida con número, días de mora y monto exacto
				4. Mencionar el total pendiente en dólares
				5. Solicitar el pago inmediato o un compromiso de pago
				6. Advertir amablemente sobre posibles suspensiones de servicio o intereses moratorios
				7. Proporcionar opciones de contacto del taller para arreglar el pago
				8. Máximo 250 palabras
				9. No incluir saludos genéricos, usar el nombre directamente
				10. Devolver SOLO el texto del mensaje, sin comillas ni formato adicional

				No incluyas texto adicional fuera del mensaje.
				""".formatted(
					cliente.getNombre(),
					totalPendiente != null ? totalPendiente : BigDecimal.ZERO,
					facturasVencidasTexto
				);

			return geminiClient.generarJsonDesdeTexto(prompt, 0.3);
		} catch (Exception e) {
			return "Hola " + cliente.getNombre() + ", le informamos que tiene facturas vencidas en nuestro taller. "
					+ "Total pendiente: $" + (totalPendiente != null ? totalPendiente : "0.00")
					+ ". Favor de regularizar su situación lo antes posible. Quedamos atentos.";
		}
	}
}
