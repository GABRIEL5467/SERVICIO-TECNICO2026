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
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "orden_repuestos")
public class OrdenRepuesto {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "orden_id", nullable = false)
	private OrdenServicio orden;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "repuesto_id", nullable = false)
	private Repuesto repuesto;

	@NotNull
	@Min(1)
	@Column(name = "cantidad", nullable = false)
	private Integer cantidad;

	@NotNull
	@DecimalMin("0")
	@Column(name = "precio_unitario", nullable = false)
	private Double precioUnitario;

	public OrdenRepuesto() {
	}

	public OrdenRepuesto(OrdenServicio orden, Repuesto repuesto, Integer cantidad, Double precioUnitario) {
		this.orden = orden;
		this.repuesto = repuesto;
		this.cantidad = cantidad;
		this.precioUnitario = precioUnitario;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public OrdenServicio getOrden() { return orden; }
	public void setOrden(OrdenServicio orden) { this.orden = orden; }
	public Repuesto getRepuesto() { return repuesto; }
	public void setRepuesto(Repuesto repuesto) { this.repuesto = repuesto; }
	public Integer getCantidad() { return cantidad; }
	public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }
	public Double getPrecioUnitario() { return precioUnitario; }
	public void setPrecioUnitario(Double precioUnitario) { this.precioUnitario = precioUnitario; }
	public Double getSubtotal() { return cantidad * precioUnitario; }
}
