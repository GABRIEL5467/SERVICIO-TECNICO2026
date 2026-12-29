package com.taller.serviciotecnico.dto;

public class DetalleContextoDTO {

	private String descripcion;
	private String tipo;
	private Integer cantidad;
	private Double precioUnitario;
	private Double subtotal;

	public DetalleContextoDTO() {
	}

	public DetalleContextoDTO(String descripcion, String tipo, Integer cantidad, Double precioUnitario,
			Double subtotal) {
		this.descripcion = descripcion;
		this.tipo = tipo;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.subtotal = subtotal;
	}

	public String getDescripcion() {
		return descripcion;
	}

	public void setDescripcion(String descripcion) {
		this.descripcion = descripcion;
	}

	public String getTipo() {
		return tipo;
	}

	public void setTipo(String tipo) {
		this.tipo = tipo;
	}

	public Integer getCantidad() {
		return cantidad;
	}

	public void setCantidad(Integer cantidad) {
		this.cantidad = cantidad;
	}

	public Double getPrecioUnitario() {
		return precioUnitario;
	}

	public void setPrecioUnitario(Double precioUnitario) {
		this.precioUnitario = precioUnitario;
	}

	public Double getSubtotal() {
		return subtotal;
	}

	public void setSubtotal(Double subtotal) {
		this.subtotal = subtotal;
	}
}
