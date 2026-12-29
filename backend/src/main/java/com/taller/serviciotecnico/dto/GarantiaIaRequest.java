package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GarantiaIaRequest(
		String numeroSerieImei,
		String fallaReclamada
) {}
