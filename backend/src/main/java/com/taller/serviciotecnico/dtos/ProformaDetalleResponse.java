package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;

public class ProformaDetalleResponse {

	private Long id;
	private String tipo;
	private String descripcion;
	private Integer cantidad;
	private Double precioUnitario;
	private Double subtotal;
	private Long repuestoId;
	private String repuestoNombre;

	public ProformaDetalleResponse() {
	}

	public ProformaDetalleResponse(Long id, String tipo, String descripcion, Integer cantidad, Double precioUnitario, Double subtotal, Long repuestoId, String repuestoNombre) {
		this.id = id;
		this.tipo = tipo;
		this.descripcion = descripcion;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.subtotal = subtotal;
		this.repuestoId = repuestoId;
		this.repuestoNombre = repuestoNombre;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getTipo() { return tipo; }
	public void setTipo(String tipo) { this.tipo = tipo; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public Double getSubtotal() { return subtotal; }
	public void setSubtotal(Double subtotal) { this.subtotal = subtotal; }
	public Long getRepuestoId() { return repuestoId; }
	public void setRepuestoId(Long repuestoId) { this.repuestoId = repuestoId; }
	public String getRepuestoNombre() { return repuestoNombre; }
	public void setRepuestoNombre(String repuestoNombre) { this.repuestoNombre = repuestoNombre; }
}
