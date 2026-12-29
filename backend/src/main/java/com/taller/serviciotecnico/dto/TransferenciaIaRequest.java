package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TransferenciaIaRequest(
		String imagenBase64,
		String mimeType,
		Double montoEsperado
) {}
