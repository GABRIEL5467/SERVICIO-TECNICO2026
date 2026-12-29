package com.taller.serviciotecnico.facturacion;

import java.math.BigDecimal;
import java.util.List;

	public record FacturaResponse(
		Long id,
		String numeroFacturaCompleto,
		String establecimiento,
		String puntoEmision,
		String secuencial,
		String clienteNombre,
		String clienteIdentificacion,
		String formaPagoSri,
		String numeroComprobanteTransferencia,
		String bancoOrigenTransferencia,
		BigDecimal montoTransferencia,
		BigDecimal subtotal15,
		BigDecimal subtotal0,
		BigDecimal totalDescuento,
		BigDecimal valorIva15,
		BigDecimal totalFactura,
		String condicionPago,
		BigDecimal saldoPendiente,
		String estadoPago,
		BigDecimal totalConInteres,
		BigDecimal valorCuotaMensual,
		Integer numeroCuotas,
		BigDecimal porcentajeInteres,
		String estadoFactura,
		Long ordenServicioId,
		Long proformaId,
		List<FacturaDetalleResponse> detalles
) {
}
