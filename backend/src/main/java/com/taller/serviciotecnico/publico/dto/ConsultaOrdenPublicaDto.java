package com.taller.serviciotecnico.publico.dto;

import java.time.LocalDateTime;

public record ConsultaOrdenPublicaDto(
		String numeroOrden,
		String clienteNombreEnmascarado,
		String equipoResumen,
		String fallaReportada,
		LocalDateTime fechaIngreso,
		String estadoActual,
		String diagnosticoTecnicoPublico,
		ProformaPublicaDto proformaAsociada
) {
}