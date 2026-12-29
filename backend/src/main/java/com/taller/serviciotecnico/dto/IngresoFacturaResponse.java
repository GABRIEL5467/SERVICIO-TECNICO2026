package com.taller.serviciotecnico.dto;

public record IngresoFacturaResponse(
	int productosNuevosCreados,
	int productosActualizados,
	int seriesImeisRegistrados,
	String mensaje
) {}
