package com.taller.serviciotecnico.rma.dto;

public record RmaRegistroResponse(
		Long id,
		String codigoRma,
		String estadoRma,
		String mensaje
) {}
