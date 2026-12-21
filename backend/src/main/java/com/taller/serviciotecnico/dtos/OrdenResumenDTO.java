package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;

public class OrdenResumenDTO {

	private Long id;
	private String cliente;
	private String estado;
	private LocalDateTime fechaCreacion;

	public OrdenResumenDTO() {
	}

	public OrdenResumenDTO(Long id, String cliente, String estado, LocalDateTime fechaCreacion) {
		this.id = id;
		this.cliente = cliente;
		this.estado = estado;
		this.fechaCreacion = fechaCreacion;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getCliente() { return cliente; }
	public void setCliente(String cliente) { this.cliente = cliente; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public LocalDateTime getFechaCreacion() { return fechaCreacion; }
	public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
}
