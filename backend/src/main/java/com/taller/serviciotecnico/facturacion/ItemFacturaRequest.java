package com.taller.serviciotecnico.facturacion;

import java.math.BigDecimal;
import java.util.List;

public record ItemFacturaRequest(
		Long productoId,
		String codigoProducto,
		String descripcion,
		Integer cantidad,
		BigDecimal precioUnitarioSinIva,
		BigDecimal descuentoUsd,
		List<String> seriesImeis
) {
}
