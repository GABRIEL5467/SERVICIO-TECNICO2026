package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record VozRecepcionRequest(
		String transcripcionTexto
) {}
