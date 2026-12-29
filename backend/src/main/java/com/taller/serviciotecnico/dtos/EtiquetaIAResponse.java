package com.taller.serviciotecnico.dto;

public record EtiquetaIAResponse(
	String tipoEquipo,
	String marca,
	String modelo,
	String numeroSerie
) {
}
