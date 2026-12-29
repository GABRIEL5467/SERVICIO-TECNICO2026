package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(name = "factura_detalles")
public class FacturaDetalle {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "factura_id", nullable = false)
	private Factura factura;

	@Column(name = "producto_id")
	private Long productoId;

	@Size(max = 100)
	@Column(name = "codigo_producto", length = 100)
	private String codigoProducto;

	@NotBlank
	@Size(max = 300)
	@Column(name = "descripcion", nullable = false, length = 300)
	private String descripcion;

	@NotNull
	@Min(1)
	@Column(name = "cantidad", nullable = false)
	private Integer cantidad = 1;

	@DecimalMin("0")
	@Column(name = "precio_unitario_sin_iva", nullable = false, precision = 14, scale = 4)
	private BigDecimal precioUnitarioSinIva = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "descuento_usd", nullable = false, precision = 14, scale = 4)
	private BigDecimal descuentoUsd = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "subtotal_sin_iva", nullable = false, precision = 14, scale = 4)
	private BigDecimal subtotalSinIva = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "valor_iva", nullable = false, precision = 14, scale = 4)
	private BigDecimal valorIva = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "total_linea", nullable = false, precision = 14, scale = 4)
	private BigDecimal totalLinea = BigDecimal.ZERO;

	@Size(max = 500)
	@Column(name = "series_imeis_vendidos", length = 500)
	private String seriesImeisVendidos;

	public FacturaDetalle() {
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }

	public Factura getFactura() { return factura; }
	public void setFactura(Factura factura) { this.factura = factura; }

	public Long getProductoId() { return productoId; }
	public void setProductoId(Long productoId) { this.productoId = productoId; }

	public String getCodigoProducto() { return codigoProducto; }
	public void setCodigoProducto(String codigoProducto) { this.codigoProducto = codigoProducto; }

	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }

	public BigDecimal getPrecioUnitarioSinIva() { return precioUnitarioSinIva; }
	public void setPrecioUnitarioSinIva(BigDecimal precioUnitarioSinIva) { this.precioUnitarioSinIva = precioUnitarioSinIva != null ? precioUnitarioSinIva : BigDecimal.ZERO; }

	public BigDecimal getDescuentoUsd() { return descuentoUsd; }
	public void setDescuentoUsd(BigDecimal descuentoUsd) { this.descuentoUsd = descuentoUsd != null ? descuentoUsd : BigDecimal.ZERO; }

	public BigDecimal getSubtotalSinIva() { return subtotalSinIva; }
	public void setSubtotalSinIva(BigDecimal subtotalSinIva) { this.subtotalSinIva = subtotalSinIva != null ? subtotalSinIva : BigDecimal.ZERO; }

	public BigDecimal getValorIva() { return valorIva; }
	public void setValorIva(BigDecimal valorIva) { this.valorIva = valorIva != null ? valorIva : BigDecimal.ZERO; }

	public BigDecimal getTotalLinea() { return totalLinea; }
	public void setTotalLinea(BigDecimal totalLinea) { this.totalLinea = totalLinea != null ? totalLinea : BigDecimal.ZERO; }

	public String getSeriesImeisVendidos() { return seriesImeisVendidos; }
	public void setSeriesImeisVendidos(String seriesImeisVendidos) { this.seriesImeisVendidos = seriesImeisVendidos; }
}
