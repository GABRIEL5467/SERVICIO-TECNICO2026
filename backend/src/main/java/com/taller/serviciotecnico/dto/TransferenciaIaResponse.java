package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TransferenciaIaResponse(
		String bancoOrigen,
		String numeroComprobante,
		BigDecimal montoTransferido,
		String fechaHoraComprobante,
		String beneficiarioDetectado,
		List<String> alertasValidacion
) {}
