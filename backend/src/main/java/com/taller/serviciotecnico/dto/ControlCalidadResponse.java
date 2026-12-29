package com.taller.serviciotecnico.dto;

import java.util.List;

public record ControlCalidadResponse(
		String nivelRiesgoGarantia,
		String advertenciaPrincipal,
		List<ItemChecklist> checklistVerificacion
) {
	public record ItemChecklist(
			String id,
			String puntoControl,
			String motivoTecnico
	) {}
}