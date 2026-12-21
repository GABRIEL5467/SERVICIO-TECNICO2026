package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;

public class OrdenRepuestoResponse {

	private Long id;
	private Long repuestoId;
	private String repuestoNombre;
	private Integer cantidad;
	private Double precioUnitario;
	private Double subtotal;

	public OrdenRepuestoResponse() {
	}

	public OrdenRepuestoResponse(Long id, Long repuestoId, String repuestoNombre, Integer cantidad, Double precioUnitario, Double subtotal) {
		this.id = id;
		this.repuestoId = repuestoId;
		this.repuestoNombre = repuestoNombre;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.subtotal = subtotal;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public Long getRepuestoId() { return repuestoId; }
	public void setRepuestoId(Long repuestoId) { this.repuestoId = repuestoId; }
	public String getRepuestoNombre() { return repuestoNombre; }
	public void setRepuestoNombre(String repuestoNombre) { this.repuestoNombre = repuestoNombre; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public Double getSubtotal() { return subtotal; }
	public void setSubtotal(Double subtotal) { this.subtotal = subtotal; }
}
