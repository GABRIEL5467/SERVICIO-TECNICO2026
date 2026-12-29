package com.taller.serviciotecnico.postventa.dto;

public record RecordatorioMantenimientoRequest(
		Long ordenId,
		Integer mesesIntervalo,
		String nombreCliente,
		String telefono,
		String equipo
) {}
