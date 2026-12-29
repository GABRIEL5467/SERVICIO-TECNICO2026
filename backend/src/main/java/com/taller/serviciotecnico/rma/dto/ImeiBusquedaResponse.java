package com.taller.serviciotecnico.rma.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ImeiBusquedaResponse(
		Long productoId,
		String codigo,
		String nombre,
		String descripcion,
		BigDecimal costoPromedio,
		Integer stock,
		String estadoSerie,
		String proveedor,
		String numeroFacturaCompra,
		LocalDateTime fechaCompra,
		Boolean existeRmaAbierto
) {}
