package com.taller.serviciotecnico.publico.dto;

import java.math.BigDecimal;
import java.util.List;

public record ItemProformaPublicoDto(
		String descripcion,
		Integer cantidad,
		BigDecimal precioUnitarioConIva,
		BigDecimal subtotalConIva,
		BigDecimal totalConIva15
) {
}