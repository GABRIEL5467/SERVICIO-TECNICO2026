package com.taller.serviciotecnico.rma.dto;

public record RmaResolucionRequest(
		String resolucionTipo,
		String numeroSerieImeiNuevo,
		String numeroNotaCredito,
		String observacionCierre
) {}
