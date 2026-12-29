package com.taller.serviciotecnico.dto;

import java.util.ArrayList;
import java.util.List;

public class AsignacionSerieItemDto {

	private Long proformaItemId;
	private Long productoId;
	private List<Long> serieIds = new ArrayList<>();

	public AsignacionSerieItemDto() {
	}

	public Long getProformaItemId() { return proformaItemId; }
	public void setProformaItemId(Long proformaItemId) { this.proformaItemId = proformaItemId; }
	public Long getProductoId() { return productoId; }
	public void setProductoId(Long productoId) { this.productoId = productoId; }
	public List<Long> getSerieIds() { return serieIds; }
	public void setSerieIds(List<Long> serieIds) { this.serieIds = serieIds != null ? serieIds : new ArrayList<>(); }
}