package com.taller.serviciotecnico.rma.dto;

public record RmaKpisDTO(
		Integer abiertosEnProveedor,
		Integer cerradosConCambio,
		Integer cerradosNotaCredito,
		Integer rechazados
) {}
