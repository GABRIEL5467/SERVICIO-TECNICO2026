package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;

public class ProformaDetalleRequest {

	private String tipo;
	private String descripcion;
	private Integer cantidad;
	private Double precioUnitario;
	private Long repuestoId;
	private BigDecimal margenRealPorcentaje;
	private BigDecimal precioVentaSinIva;
	private BigDecimal precioVentaConIva;
	private BigDecimal utilidadUsd;
	private BigDecimal recargoCostoPorcentaje;

	public ProformaDetalleRequest() {
	}

	public String getTipo() { return tipo; }
	public void setTipo(String tipo) { this.tipo = tipo; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public Long getRepuestoId() { return repuestoId; }
	public void setRepuestoId(Long repuestoId) { this.repuestoId = repuestoId; }
	public BigDecimal getMargenRealPorcentaje() { return margenRealPorcentaje; }
	public void setMargenRealPorcentaje(BigDecimal margenRealPorcentaje) { this.margenRealPorcentaje = margenRealPorcentaje; }
	public BigDecimal getPrecioVentaSinIva() { return precioVentaSinIva; }
	public void setPrecioVentaSinIva(BigDecimal precioVentaSinIva) { this.precioVentaSinIva = precioVentaSinIva; }
	public BigDecimal getPrecioVentaConIva() { return precioVentaConIva; }
	public void setPrecioVentaConIva(BigDecimal precioVentaConIva) { this.precioVentaConIva = precioVentaConIva; }
	public BigDecimal getUtilidadUsd() { return utilidadUsd; }
	public void setUtilidadUsd(BigDecimal utilidadUsd) { this.utilidadUsd = utilidadUsd; }
	public BigDecimal getRecargoCostoPorcentaje() { return recargoCostoPorcentaje; }
	public void setRecargoCostoPorcentaje(BigDecimal recargoCostoPorcentaje) { this.recargoCostoPorcentaje = recargoCostoPorcentaje; }
}
