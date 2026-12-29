package com.taller.serviciotecnico.facturacion;

import java.math.BigDecimal;

	public record EmitirFacturaRequest(
		String tipoIdentificacion,
		String numeroIdentificacion,
		String nombreCliente,
		String telefono,
		String email,
		String formaPagoSri,
		String condicionPago,
		java.math.BigDecimal abonoInicial,
		java.util.List<ItemFacturaRequest> items,
		Long ordenServicioId,
		Long proformaId,
		String usuarioEmisor,
		String observaciones,
		String numeroComprobanteTransferencia,
		String bancoOrigenTransferencia,
		java.math.BigDecimal montoTransferencia,
		Integer plazoMeses,
		Integer numeroCuotas,
		BigDecimal porcentajeInteres
	) {
	}
