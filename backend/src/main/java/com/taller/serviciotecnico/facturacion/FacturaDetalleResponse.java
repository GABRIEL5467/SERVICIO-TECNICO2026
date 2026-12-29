package com.taller.serviciotecnico.facturacion;

import java.math.BigDecimal;

public record FacturaDetalleResponse(
		Long id,
		Long productoId,
		String codigoProducto,
		String descripcion,
		Integer cantidad,
		BigDecimal precioUnitarioSinIva,
		BigDecimal descuentoUsd,
		BigDecimal subtotalSinIva,
		BigDecimal valorIva,
		BigDecimal totalLinea,
		String seriesImeisVendidos
) {
}
