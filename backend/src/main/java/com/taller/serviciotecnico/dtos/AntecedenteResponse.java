package com.taller.serviciotecnico.dto;

import java.util.List;

public record AntecedenteResponse(
		boolean hayCoincidencias,
		String resumenAlerta,
		List<CasoRelacionado> casosRelacionados
) {
	public record CasoRelacionado(
			String numeroOrden,
			String fecha,
			String fallaPasada,
			String solucionAplicada,
			String nivelSimilitud
	) {
	}
}