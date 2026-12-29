package com.taller.serviciotecnico.dto;

public record AnalizarOrdenIARequest(
	String equipo,
	String fallaReportada,
	String observacionesRecepcion,
	String notasTecnico
) {
}
