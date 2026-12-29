package com.taller.serviciotecnico.dto;

import java.util.List;

public record ControlCalidadRequest(
		String tipoEquipo,
		String marca,
		String modelo,
		String fallaReportada,
		String observacionesRecepcion,
		String trabajoRealizado,
		List<String> repuestosUsados
) {
}