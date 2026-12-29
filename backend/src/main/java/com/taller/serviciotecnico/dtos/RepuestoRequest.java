package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;

public class RepuestoRequest {

	private String nombre;
	private String codigo;
	private String sku;
	private Integer stock;
	private Double precioUnitario;
	private String descripcion;
	private String proveedor;
	private String numeroFactura;
	private boolean requiereSerie;
	private BigDecimal costoUltimaCompra;
	private BigDecimal costoPromedio;
	private BigDecimal precioVentaSinIva;
	private BigDecimal precioVentaConIva;
	private BigDecimal margenRealPorcentaje;
	private BigDecimal recargoCostoPorcentaje;

	public RepuestoRequest() {
	}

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
}
