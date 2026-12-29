package com.taller.serviciotecnico.dto;

import java.util.List;
import java.util.Map;

public record AnalistaResponse(
		String respuestaEjecutiva,
		List<Map<String, Object>> datosCrudos,
		String sqlGenerado
) {
}