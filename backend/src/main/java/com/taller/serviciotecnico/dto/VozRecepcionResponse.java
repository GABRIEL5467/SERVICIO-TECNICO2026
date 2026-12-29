package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record VozRecepcionResponse(
		String clienteNombre,
		String tipoEquipo,
		String marca,
		String modelo,
		String fallaReportada,
		String accesoriosEntregados,
		String observacionesFisicas
) {}
