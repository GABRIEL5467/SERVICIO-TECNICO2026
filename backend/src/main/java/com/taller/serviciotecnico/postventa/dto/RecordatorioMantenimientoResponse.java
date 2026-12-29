package com.taller.serviciotecnico.postventa.dto;

public record RecordatorioMantenimientoResponse(
		Long ordenId,
		String mensajeIA,
		String enlaceWhatsApp
) {}
