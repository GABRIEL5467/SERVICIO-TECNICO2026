package com.taller.serviciotecnico.dto;

import java.util.List;

public class ProformaRequest {

	private Long ordenId;
	private Integer validezDias;
	private Double ivaPorcentaje;
	private List<ProformaDetalleRequest> detalles;
	private String observaciones;

	public ProformaRequest() {
	}

	public Long getOrdenId() {
		return ordenId;
	}

	public void setOrdenId(Long ordenId) {
		this.ordenId = ordenId;
	}

	public Integer getValidezDias() {
		return validezDias;
	}

	public void setValidezDias(Integer validezDias) {
		this.validezDias = validezDias;
	}

	public Double getIvaPorcentaje() {
		return ivaPorcentaje;
	}

	public void setIvaPorcentaje(Double ivaPorcentaje) {
		this.ivaPorcentaje = ivaPorcentaje;
	}

	public List<ProformaDetalleRequest> getDetalles() {
		return detalles;
	}

	public void setDetalles(List<ProformaDetalleRequest> detalles) {
		this.detalles = detalles;
	}

	public String getObservaciones() {
		return observaciones;
	}

	public void setObservaciones(String observaciones) {
		this.observaciones = observaciones;
	}
}
