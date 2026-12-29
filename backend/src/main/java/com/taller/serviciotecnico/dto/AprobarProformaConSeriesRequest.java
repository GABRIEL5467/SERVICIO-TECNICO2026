package com.taller.serviciotecnico.dto;

import java.util.ArrayList;
import java.util.List;

public class AprobarProformaConSeriesRequest {

	private Long proformaId;
	private List<AsignacionSerieItemDto> asignaciones = new ArrayList<>();

	public AprobarProformaConSeriesRequest() {
	}

	public Long getProformaId() { return proformaId; }
	public void setProformaId(Long proformaId) { this.proformaId = proformaId; }
	public List<AsignacionSerieItemDto> getAsignaciones() { return asignaciones; }
	public void setAsignaciones(List<AsignacionSerieItemDto> asignaciones) { this.asignaciones = asignaciones != null ? asignaciones : new ArrayList<>(); }
}