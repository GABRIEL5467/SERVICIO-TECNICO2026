package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;

public class ProductoSerieResponse {

	private Long id;
	private Long productoId;
	private String productoNombre;
	private String numeroSerie;
	private String estado;
	private LocalDateTime fechaIngreso;
	private LocalDateTime fechaSalida;
	private LocalDateTime fechaVenta;
	private LocalDateTime garantiaLimite;
	private boolean enGarantia;
	private String cliente;
	private String numeroFactura;

	public ProductoSerieResponse() {
	}

	public ProductoSerieResponse(Long id, Long productoId, String productoNombre, String numeroSerie, String estado, LocalDateTime fechaIngreso, LocalDateTime fechaSalida, LocalDateTime fechaVenta, LocalDateTime garantiaLimite, boolean enGarantia, String cliente, String numeroFactura) {
		this.id = id;
		this.productoId = productoId;
		this.productoNombre = productoNombre;
		this.numeroSerie = numeroSerie;
		this.estado = estado;
		this.fechaIngreso = fechaIngreso;
		this.fechaSalida = fechaSalida;
		this.fechaVenta = fechaVenta;
		this.garantiaLimite = garantiaLimite;
		this.enGarantia = enGarantia;
		this.cliente = cliente;
		this.numeroFactura = numeroFactura;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public Long getProductoId() { return productoId; }
	public void setProductoId(Long productoId) { this.productoId = productoId; }
	public String getProductoNombre() { return productoNombre; }
	public void setProductoNombre(String productoNombre) { this.productoNombre = productoNombre; }
	public String getNumeroSerie() { return numeroSerie; }
	public void setNumeroSerie(String numeroSerie) { this.numeroSerie = numeroSerie; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public LocalDateTime getFechaIngreso() { return fechaIngreso; }
	public void setFechaIngreso(LocalDateTime fechaIngreso) { this.fechaIngreso = fechaIngreso; }
	public LocalDateTime getFechaSalida() { return fechaSalida; }
	public void setFechaSalida(LocalDateTime fechaSalida) { this.fechaSalida = fechaSalida; }
	public LocalDateTime getFechaVenta() { return fechaVenta; }
	public void setFechaVenta(LocalDateTime fechaVenta) { this.fechaVenta = fechaVenta; }
	public LocalDateTime getGarantiaLimite() { return garantiaLimite; }
	public void setGarantiaLimite(LocalDateTime garantiaLimite) { this.garantiaLimite = garantiaLimite; }
	public boolean isEnGarantia() { return enGarantia; }
	public void setEnGarantia(boolean enGarantia) { this.enGarantia = enGarantia; }
	public String getCliente() { return cliente; }
	public void setCliente(String cliente) { this.cliente = cliente; }
	public String getNumeroFactura() { return numeroFactura; }
	public void setNumeroFactura(String numeroFactura) { this.numeroFactura = numeroFactura; }
}
