package com.taller.serviciotecnico.rma.dto;

public record RmaRegistroRequest(
		String numeroSerieImei,
		String proveedorNombre,
		String numeroFacturaCompraRef,
		String motivoFalla
) {}
