package com.taller.serviciotecnico.postventa.dto;

public record MantenimientoPreventivoResumenDTO(
		Integer totalOrdenes,
		Integer pendientesRecordatorio,
		Integer enviadas,
		Integer descartadas
) {}
