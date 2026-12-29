package com.taller.serviciotecnico.rma.dto;

public record RmaResolucionResponse(
		Long id,
		String codigoRma,
		String estadoRma,
		String resolucionTipo,
		String mensaje
) {}
