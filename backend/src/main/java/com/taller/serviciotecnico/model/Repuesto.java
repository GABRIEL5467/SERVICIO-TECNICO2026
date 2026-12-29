package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(name = "repuestos")
public class Repuesto {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 150)
	@Column(name = "nombre", nullable = false, length = 150)
	private String nombre;

	@Size(max = 100)
	@Column(name = "codigo", length = 100)
	private String codigo;

	@Size(max = 100)
	@Column(name = "sku", length = 100)
	private String sku;

	@Column(name = "stock", nullable = false)
	private Integer stock = 0;

	@NotNull
	@DecimalMin("0")
	@Column(name = "precio_unitario", nullable = false)
	private Double precioUnitario = 0.0;

	@Size(max = 500)
	@Column(name = "descripcion", length = 500)
	private String descripcion;

	@Size(max = 150)
	@Column(name = "proveedor", length = 150)
	private String proveedor;

	@Size(max = 100)
	@Column(name = "numero_factura", length = 100)
	private String numeroFactura;

	@Column(name = "requiere_serie")
	private Boolean requiereSerie = false;

	@Column(name = "costo_ultima_compra", precision = 12, scale = 4)
	private BigDecimal costoUltimaCompra = BigDecimal.ZERO;

	@Column(name = "costo_promedio", precision = 12, scale = 4)
	private BigDecimal costoPromedio = BigDecimal.ZERO;

	@Column(name = "precio_venta_sin_iva", precision = 12, scale = 4)
	private BigDecimal precioVentaSinIva = BigDecimal.ZERO;

	@Column(name = "precio_venta_con_iva", precision = 12, scale = 4)
	private BigDecimal precioVentaConIva = BigDecimal.ZERO;

	@Column(name = "margen_real_porcentaje", precision = 12, scale = 4, nullable = false)
	private BigDecimal margenRealPorcentaje = new BigDecimal("25.0000");

	@Column(name = "recargo_costo_porcentaje", precision = 12, scale = 4)
	private BigDecimal recargoCostoPorcentaje = BigDecimal.ZERO;

	public Repuesto() {
	}

	public Repuesto(String nombre, String codigo, Integer stock, Double precioUnitario, String descripcion) {
		this.nombre = nombre;
		this.codigo = codigo;
		this.stock = stock;
		this.precioUnitario = precioUnitario;
		this.descripcion = descripcion;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getNombre() {
		return nombre;
	}

	public void setNombre(String nombre) {
		this.nombre = nombre;
	}

	public String getCodigo() { return codigo; }
	public void setCodigo(String codigo) { this.codigo = codigo; }
	public String getSku() { return sku; }
	public void setSku(String sku) { this.sku = sku; }

	public Integer getStock() {
		return stock;
	}

	public void setStock(Integer stock) {
		this.stock = stock;
	}

	public Double getPrecioUnitario() {
		return precioUnitario;
	}

	public void setPrecioUnitario(Double precioUnitario) {
		this.precioUnitario = precioUnitario;
	}

	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public String getProveedor() { return proveedor; }
	public void setProveedor(String proveedor) { this.proveedor = proveedor; }
	public String getNumeroFactura() { return numeroFactura; }
	public void setNumeroFactura(String numeroFactura) { this.numeroFactura = numeroFactura; }
	public boolean isRequiereSerie() { return Boolean.TRUE.equals(requiereSerie); }
	public void setRequiereSerie(Boolean requiereSerie) { this.requiereSerie = requiereSerie; }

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
