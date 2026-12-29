package com.taller.serviciotecnico.rma.dto;

import java.time.LocalDateTime;

public record RmaListadoDTO(
		Long id,
		String codigoRma,
		LocalDateTime fechaEnvioProveedor,
		String productoNombre,
		String productoCodigo,
		String numeroSerieImeiOriginal,
		String proveedorNombre,
		String numeroFacturaCompraRef,
		String motivoFalla,
		String estadoRma,
		String resolucionTipo,
		String numeroSerieImeiNuevo,
		String numeroNotaCredito,
		LocalDateTime fechaCierre,
		String usuarioRegistro
) {}
