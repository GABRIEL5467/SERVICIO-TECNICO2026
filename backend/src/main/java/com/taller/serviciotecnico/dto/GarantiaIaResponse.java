package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.time.LocalDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GarantiaIaResponse(
		boolean encontrado,
		String numeroSerieImei,
		Integer diasTranscurridos,
		Boolean dentroDePlazo30Dias,
		String veredictoSugerido,
		String analisisTecnicoLegal,
		List<EventoTrazabilidad> historialTrazabilidad
) {
	public record EventoTrazabilidad(
			String fecha,
			String tipoEvento,
			String descripcion,
			String documento
	) {}
}
