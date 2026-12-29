package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.util.List;

public class RepuestoResponse {

	private Long id;
	private String nombre;
	private String codigo;
	private String sku;
	private Integer stock;
	private Double precioUnitario;
	private String descripcion;
	private String proveedor;
	private String numeroFactura;
	private boolean requiereSerie;
	private List<String> seriesDisponibles;
	private BigDecimal costoUltimaCompra;
	private BigDecimal costoPromedio;
	private BigDecimal precioVentaSinIva;
	private BigDecimal precioVentaConIva;
	private BigDecimal margenRealPorcentaje;
	private BigDecimal recargoCostoPorcentaje;
	private BigDecimal utilidadUsd;

	public RepuestoResponse() {
	}

	public RepuestoResponse(Long id, String nombre, String codigo, String sku, Integer stock, Double precioUnitario, String descripcion, String proveedor, String numeroFactura) {
		this.id = id;
		this.nombre = nombre;
		this.codigo = codigo;
		this.sku = sku;
		this.stock = stock;
		this.precioUnitario = precioUnitario;
		this.descripcion = descripcion;
		this.proveedor = proveedor;
		this.numeroFactura = numeroFactura;
	}

	public RepuestoResponse(Long id, String nombre, String codigo, String sku, Integer stock, Double precioUnitario, String descripcion, String proveedor, String numeroFactura, boolean requiereSerie) {
		this(id, nombre, codigo, sku, stock, precioUnitario, descripcion, proveedor, numeroFactura);
		this.requiereSerie = requiereSerie;
	}

	public RepuestoResponse(Long id, String nombre, String codigo, String sku, Integer stock, Double precioUnitario, String descripcion, String proveedor, String numeroFactura, boolean requiereSerie, List<String> seriesDisponibles) {
		this(id, nombre, codigo, sku, stock, precioUnitario, descripcion, proveedor, numeroFactura, requiereSerie);
		this.seriesDisponibles = seriesDisponibles;
	}

	public RepuestoResponse(Long id, String nombre, String codigo, String sku, Integer stock, Double precioUnitario, String descripcion, String proveedor, String numeroFactura, boolean requiereSerie, List<String> seriesDisponibles, BigDecimal costoUltimaCompra, BigDecimal costoPromedio, BigDecimal precioVentaSinIva, BigDecimal precioVentaConIva, BigDecimal margenRealPorcentaje, BigDecimal recargoCostoPorcentaje, BigDecimal utilidadUsd) {
		this(id, nombre, codigo, sku, stock, precioUnitario, descripcion, proveedor, numeroFactura, requiereSerie, seriesDisponibles);
		this.costoUltimaCompra = costoUltimaCompra;
		this.costoPromedio = costoPromedio;
		this.precioVentaSinIva = precioVentaSinIva;
		this.precioVentaConIva = precioVentaConIva;
		this.margenRealPorcentaje = margenRealPorcentaje;
		this.recargoCostoPorcentaje = recargoCostoPorcentaje;
		this.utilidadUsd = utilidadUsd;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getNombre() { return nombre; }
	public void setNombre(String nombre) { this.nombre = nombre; }
	public String getCodigo() { return codigo; }
	public void setCodigo(String codigo) { this.codigo = codigo; }
	public String getSku() { return sku; }
	public void setSku(String sku) { this.sku = sku; }
	public Integer getStock() { return stock; }
	public void setStock(Integer stock) { this.stock = stock; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public String getProveedor() { return proveedor; }
	public void setProveedor(String proveedor) { this.proveedor = proveedor; }
	public String getNumeroFactura() { return numeroFactura; }
	public void setNumeroFactura(String numeroFactura) { this.numeroFactura = numeroFactura; }
	public boolean isRequiereSerie() { return requiereSerie; }
	public List<String> getSeriesDisponibles() { return seriesDisponibles; }
	public void setSeriesDisponibles(List<String> seriesDisponibles) { this.seriesDisponibles = seriesDisponibles; }
	public void setRequiereSerie(boolean requiereSerie) { this.requiereSerie = requiereSerie; }

	public BigDecimal getCostoUltimaCompra() { return costoUltimaCompra; }
	public void setCostoUltimaCompra(BigDecimal costoUltimaCompra) { this.costoUltimaCompra = costoUltimaCompra; }
	public BigDecimal getCostoPromedio() { return costoPromedio; }
	public void setCostoPromedio(BigDecimal costoPromedio) { this.costoPromedio = costoPromedio; }
	public BigDecimal getPrecioVentaSinIva() { return precioVentaSinIva; }
	public void setPrecioVentaSinIva(BigDecimal precioVentaSinIva) { this.precioVentaSinIva = precioVentaSinIva; }
	public BigDecimal getPrecioVentaConIva() { return precioVentaConIva; }
	public void setPrecioVentaConIva(BigDecimal precioVentaConIva) { this.precioVentaConIva = precioVentaConIva; }
	public BigDecimal getMargenRealPorcentaje() { return margenRealPorcentaje; }
	public void setMargenRealPorcentaje(BigDecimal margenRealPorcentaje) { this.margenRealPorcentaje = margenRealPorcentaje; }
	public BigDecimal getRecargoCostoPorcentaje() { return recargoCostoPorcentaje; }
	public void setRecargoCostoPorcentaje(BigDecimal recargoCostoPorcentaje) { this.recargoCostoPorcentaje = recargoCostoPorcentaje; }
	public BigDecimal getUtilidadUsd() { return utilidadUsd; }
	public void setUtilidadUsd(BigDecimal utilidadUsd) { this.utilidadUsd = utilidadUsd; }
}
