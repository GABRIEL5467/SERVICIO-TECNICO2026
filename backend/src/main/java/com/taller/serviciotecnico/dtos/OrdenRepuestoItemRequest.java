package com.taller.serviciotecnico.dto;

public class OrdenRepuestoItemRequest {

	private Long repuestoId;
	private Integer cantidad;
	private Double precioUnitario;

	public OrdenRepuestoItemRequest() {
	}

	public Long getRepuestoId() { return repuestoId; }
	public void setRepuestoId(Long repuestoId) { this.repuestoId = repuestoId; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
}
