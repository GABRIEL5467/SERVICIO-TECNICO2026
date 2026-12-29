package com.taller.serviciotecnico.publico.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProformaPublicaDto(
		Long proformaId,
		String numeroProforma,
		String estadoProforma,
		List<ItemProformaPublicoDto> items,
		BigDecimal totalConIva15
) {
}