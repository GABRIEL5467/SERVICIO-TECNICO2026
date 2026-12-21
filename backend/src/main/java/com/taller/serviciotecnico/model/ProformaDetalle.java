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
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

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

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "repuesto_id")
	private Repuesto repuesto;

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
	public Repuesto getRepuesto() { return repuesto; }
	public void setRepuesto(Repuesto repuesto) { this.repuesto = repuesto; }
	public Double getSubtotal() { return cantidad * precioUnitario; }
}
