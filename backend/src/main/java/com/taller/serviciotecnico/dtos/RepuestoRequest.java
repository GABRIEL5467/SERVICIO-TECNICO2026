package com.taller.serviciotecnico.dto;

public class RepuestoRequest {

	private String nombre;
	private String codigo;
	private Integer stock;
	private Double precioUnitario;
	private String descripcion;

	public RepuestoRequest() {
	}

	public String getNombre() { return nombre; }
	public void setNombre(String nombre) { this.nombre = nombre; }
	public String getCodigo() { return codigo; }
	public void setCodigo(String codigo) { this.codigo = codigo; }
	public Integer getStock() { return stock; }
	public void setStock(Integer stock) { this.stock = stock; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
}
