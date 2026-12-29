package com.taller.serviciotecnico.rma.dto;

import java.util.List;

public record RmaPanelResponse(
		RmaKpisDTO kpis,
		List<RmaListadoDTO> listado
) {}
