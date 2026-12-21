package com.taller.serviciotecnico.dto;

public class RepuestoResponse {

	private Long id;
	private String nombre;
	private String codigo;
	private Integer stock;
	private Double precioUnitario;
	private String descripcion;

	public RepuestoResponse() {
	}

	public RepuestoResponse(Long id, String nombre, String codigo, Integer stock, Double precioUnitario, String descripcion) {
		this.id = id;
		this.nombre = nombre;
		this.codigo = codigo;
		this.stock = stock;
		this.precioUnitario = precioUnitario;
		this.descripcion = descripcion;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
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
