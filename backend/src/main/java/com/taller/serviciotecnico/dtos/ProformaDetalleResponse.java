package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;

import java.util.ArrayList;
import java.util.List;

public class ProformaDetalleResponse {

	private Long id;
	private String tipo;
	private String descripcion;
	private Integer cantidad;
	private Double precioUnitario;
	private Double subtotal;
	private Long repuestoId;
	private String repuestoNombre;
	private boolean requiereSerie;
	private List<ProductoSerieResponse> seriesAsignadas = new ArrayList<>();
	private BigDecimal margenRealPorcentaje;
	private BigDecimal precioVentaSinIva;
	private BigDecimal precioVentaConIva;
	private BigDecimal utilidadUsd;
	private BigDecimal recargoCostoPorcentaje;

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

	public ProformaDetalleResponse(Long id, String tipo, String descripcion, Integer cantidad, Double precioUnitario, Double subtotal, Long repuestoId, String repuestoNombre, boolean requiereSerie, List<ProductoSerieResponse> seriesAsignadas) {
		this.id = id;
		this.tipo = tipo;
		this.descripcion = descripcion;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.subtotal = subtotal;
		this.repuestoId = repuestoId;
		this.repuestoNombre = repuestoNombre;
		this.requiereSerie = requiereSerie;
		this.seriesAsignadas = seriesAsignadas != null ? seriesAsignadas : new ArrayList<>();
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
	public boolean isRequiereSerie() { return requiereSerie; }
	public void setRequiereSerie(boolean requiereSerie) { this.requiereSerie = requiereSerie; }
	public List<ProductoSerieResponse> getSeriesAsignadas() { return seriesAsignadas; }
	public void setSeriesAsignadas(List<ProductoSerieResponse> seriesAsignadas) { this.seriesAsignadas = seriesAsignadas != null ? seriesAsignadas : new ArrayList<>(); }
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
