package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;

public class ProductoSerieResponse {

	private Long id;
	private Long productoId;
	private String numeroSerie;
	private String estado;
	private LocalDateTime fechaIngreso;
	private LocalDateTime fechaSalida;

	public ProductoSerieResponse() {
	}

	public ProductoSerieResponse(Long id, Long productoId, String numeroSerie, String estado, LocalDateTime fechaIngreso, LocalDateTime fechaSalida) {
		this.id = id;
		this.productoId = productoId;
		this.numeroSerie = numeroSerie;
		this.estado = estado;
		this.fechaIngreso = fechaIngreso;
		this.fechaSalida = fechaSalida;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public Long getProductoId() { return productoId; }
	public void setProductoId(Long productoId) { this.productoId = productoId; }
	public String getNumeroSerie() { return numeroSerie; }
	public void setNumeroSerie(String numeroSerie) { this.numeroSerie = numeroSerie; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public LocalDateTime getFechaIngreso() { return fechaIngreso; }
	public void setFechaIngreso(LocalDateTime fechaIngreso) { this.fechaIngreso = fechaIngreso; }
	public LocalDateTime getFechaSalida() { return fechaSalida; }
	public void setFechaSalida(LocalDateTime fechaSalida) { this.fechaSalida = fechaSalida; }
}