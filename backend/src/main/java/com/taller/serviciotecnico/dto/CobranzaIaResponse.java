package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CobranzaIaResponse(
		Long clienteId,
		String clienteNombre,
		String clienteTelefono,
		BigDecimal totalPendiente,
		Integer facturasPendientes,
		Integer facturasVencidas,
		Integer diasMoraMaximos,
		String nivelRiesgoCliente,
		String mensajePreventivo,
		String mensajeFormalVencido,
		List<FacturaPendienteDto> facturas
) {
	public record FacturaPendienteDto(
			Long id,
			String numeroFacturaCompleto,
			LocalDateTime fechaEmision,
			BigDecimal totalFactura,
			String estadoFactura,
			Integer diasVencida
	) {}
}
