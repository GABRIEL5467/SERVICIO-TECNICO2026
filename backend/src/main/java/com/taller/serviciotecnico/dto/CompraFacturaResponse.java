package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CompraFacturaResponse {
	private Long id;
	private String proveedor;
	private String rucProveedor;
	private String numeroFactura;
	private LocalDateTime fechaEmision;
	private BigDecimal totalFactura;
	private int cantidadItems;
	private String usuarioRegistro;

	public CompraFacturaResponse() {
	}

	public CompraFacturaResponse(Long id, String proveedor, String rucProveedor, String numeroFactura, LocalDateTime fechaEmision, BigDecimal totalFactura, int cantidadItems, String usuarioRegistro) {
		this.id = id;
		this.proveedor = proveedor;
		this.rucProveedor = rucProveedor;
		this.numeroFactura = numeroFactura;
		this.fechaEmision = fechaEmision;
		this.totalFactura = totalFactura;
		this.cantidadItems = cantidadItems;
		this.usuarioRegistro = usuarioRegistro;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getProveedor() { return proveedor; }
	public void setProveedor(String proveedor) { this.proveedor = proveedor; }
	public String getRucProveedor() { return rucProveedor; }
	public void setRucProveedor(String rucProveedor) { this.rucProveedor = rucProveedor; }
	public String getNumeroFactura() { return numeroFactura; }
	public void setNumeroFactura(String numeroFactura) { this.numeroFactura = numeroFactura; }
	public LocalDateTime getFechaEmision() { return fechaEmision; }
	public void setFechaEmision(LocalDateTime fechaEmision) { this.fechaEmision = fechaEmision; }
	public BigDecimal getTotalFactura() { return totalFactura; }
	public void setTotalFactura(BigDecimal totalFactura) { this.totalFactura = totalFactura; }
	public int getCantidadItems() { return cantidadItems; }
	public void setCantidadItems(int cantidadItems) { this.cantidadItems = cantidadItems; }
	public String getUsuarioRegistro() { return usuarioRegistro; }
	public void setUsuarioRegistro(String usuarioRegistro) { this.usuarioRegistro = usuarioRegistro; }
}
