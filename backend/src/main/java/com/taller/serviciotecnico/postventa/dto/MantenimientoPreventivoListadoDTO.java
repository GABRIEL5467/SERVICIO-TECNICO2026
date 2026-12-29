package com.taller.serviciotecnico.postventa.dto;

import java.time.LocalDateTime;

public record MantenimientoPreventivoListadoDTO(
		Long ordenId,
		String cliente,
		String clienteTelefono,
		String equipoTipo,
		String equipoMarca,
		String equipoModelo,
		String equipoNumeroSerie,
		LocalDateTime fechaEntrega,
		Integer mesesTranscurridos,
		LocalDateTime proximoMantenimiento,
		Boolean recordatorioDescartado
) {}
