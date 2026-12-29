package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "proforma_detalles")
public class ProformaDetalle {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "proforma_id", nullable = false)
	private Proforma proforma;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "tipo", nullable = false, length = 20)
	private TipoDetalleProforma tipo;

	@NotBlank
	@Size(max = 200)
	@Column(name = "descripcion", nullable = false, length = 200)
	private String descripcion;

	@NotNull
	@Min(1)
	@Column(name = "cantidad", nullable = false)
	private Integer cantidad;

	@NotNull
	@DecimalMin("0")
	@Column(name = "precio_unitario", nullable = false)
	private Double precioUnitario;

	@Column(name = "margen_real_porcentaje", precision = 12, scale = 4)
	private BigDecimal margenRealPorcentaje;

	@Column(name = "precio_venta_sin_iva", precision = 12, scale = 4)
	private BigDecimal precioVentaSinIva;

	@Column(name = "precio_venta_con_iva", precision = 12, scale = 4)
	private BigDecimal precioVentaConIva;

	@Column(name = "utilidad_usd", precision = 12, scale = 4)
	private BigDecimal utilidadUsd;

	@Column(name = "recargo_costo_porcentaje", precision = 12, scale = 4)
	private BigDecimal recargoCostoPorcentaje;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "repuesto_id")
	private Repuesto repuesto;

	@OneToMany(mappedBy = "proformaDetalle", cascade = jakarta.persistence.CascadeType.ALL, orphanRemoval = true)
	private List<ProductoSerie> seriesAsignadas = new ArrayList<>();

	public ProformaDetalle() {
	}

	public ProformaDetalle(Proforma proforma, TipoDetalleProforma tipo, String descripcion, Integer cantidad, Double precioUnitario, Repuesto repuesto) {
		this.proforma = proforma;
		this.tipo = tipo;
		this.descripcion = descripcion;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.repuesto = repuesto;
	}

	public ProformaDetalle(Proforma proforma, TipoDetalleProforma tipo, String descripcion, Integer cantidad, Double precioUnitario, BigDecimal margenRealPorcentaje, BigDecimal precioVentaSinIva, BigDecimal precioVentaConIva, BigDecimal utilidadUsd, BigDecimal recargoCostoPorcentaje, Repuesto repuesto) {
		this.proforma = proforma;
		this.tipo = tipo;
		this.descripcion = descripcion;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
		this.margenRealPorcentaje = margenRealPorcentaje;
		this.precioVentaSinIva = precioVentaSinIva;
		this.precioVentaConIva = precioVentaConIva;
		this.utilidadUsd = utilidadUsd;
		this.recargoCostoPorcentaje = recargoCostoPorcentaje;
		this.repuesto = repuesto;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public Proforma getProforma() { return proforma; }
	public void setProforma(Proforma proforma) { this.proforma = proforma; }
	public TipoDetalleProforma getTipo() { return tipo; }
	public void setTipo(TipoDetalleProforma tipo) { this.tipo = tipo; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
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
	public Repuesto getRepuesto() { return repuesto; }
	public void setRepuesto(Repuesto repuesto) { this.repuesto = repuesto; }
	public List<ProductoSerie> getSeriesAsignadas() { return seriesAsignadas; }
	public void setSeriesAsignadas(List<ProductoSerie> seriesAsignadas) { this.seriesAsignadas = seriesAsignadas != null ? seriesAsignadas : new ArrayList<>(); }
	public Double getSubtotal() { return cantidad * precioUnitario; }
}
