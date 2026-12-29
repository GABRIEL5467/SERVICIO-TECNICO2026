package com.taller.serviciotecnico.dto;

public record AntecedenteRequest(
		Long ordenId,
		String tipoEquipo,
		String marca,
		String modelo,
		String fallaActual
) {
}