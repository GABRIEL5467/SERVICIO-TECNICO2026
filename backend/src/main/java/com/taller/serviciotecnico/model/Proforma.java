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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "proformas")
public class Proforma {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 50)
	@Column(name = "numero", nullable = false, length = 50, unique = true)
	private String numero;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "orden_id", nullable = false)
	private OrdenServicio orden;

	@NotNull
	@DecimalMin("0")
	@Column(name = "subtotal", nullable = false)
	private Double subtotal = 0.0;

	@NotNull
	@DecimalMin("0")
	@Column(name = "iva_porcentaje", nullable = false)
	private Double ivaPorcentaje = 15.0;

	@NotNull
	@DecimalMin("0")
	@Column(name = "iva_monto", nullable = false)
	private Double ivaMonto = 0.0;

	@NotNull
	@DecimalMin("0")
	@Column(name = "total", nullable = false)
	private Double total = 0.0;

	@NotNull
	@Min(1)
	@Column(name = "validez_dias", nullable = false)
	private Integer validezDias = 30;

	@Column(name = "fecha_emision")
	private LocalDate fechaEmision;

	@Column(name = "fecha_validez")
	private LocalDate fechaValidez;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "estado", nullable = false, length = 20)
	private EstadoProforma estado = EstadoProforma.BORRADOR;

	@Size(max = 1000)
	@Column(name = "observaciones", length = 1000)
	private String observaciones;

	@Column(name = "fecha_aprobacion")
	private LocalDateTime fechaAprobacion;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "aprobado_por")
	private Usuario aprobadoPor;

	@OneToMany(mappedBy = "proforma", cascade = jakarta.persistence.CascadeType.ALL, orphanRemoval = true)
	private List<ProformaDetalle> detalles = new ArrayList<>();

	public Proforma() {
	}

	public Proforma(OrdenServicio orden, Integer validezDias) {
		this.orden = orden;
		this.validezDias = validezDias != null ? validezDias : 30;
		this.ivaPorcentaje = 15.0;
		this.estado = EstadoProforma.BORRADOR;
		this.fechaEmision = LocalDate.now();
		this.fechaValidez = this.fechaEmision.plusDays(this.validezDias);
		this.numero = "PRO-" + System.currentTimeMillis();
		this.detalles = new ArrayList<>();
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getNumero() { return numero; }
	public void setNumero(String numero) { this.numero = numero; }
	public OrdenServicio getOrden() { return orden; }
	public void setOrden(OrdenServicio orden) { this.orden = orden; }
	public Double getSubtotal() { return subtotal; }
	public void setSubtotal(Double subtotal) { this.subtotal = subtotal; }
	public Double getIvaPorcentaje() { return ivaPorcentaje; }
	public void setIvaPorcentaje(Double ivaPorcentaje) { this.ivaPorcentaje = ivaPorcentaje; }
	public Double getIvaMonto() { return ivaMonto; }
	public void setIvaMonto(Double ivaMonto) { this.ivaMonto = ivaMonto; }
	public Double getTotal() { return total; }
	public void setTotal(Double total) { this.total = total; }
	public Integer getValidezDias() { return validezDias; }
	public void setValidezDias(Integer validezDias) { this.validezDias = validezDias; }
	public LocalDate getFechaEmision() { return fechaEmision; }
	public void setFechaEmision(LocalDate fechaEmision) { this.fechaEmision = fechaEmision; }
	public LocalDate getFechaValidez() { return fechaValidez; }
	public void setFechaValidez(LocalDate fechaValidez) { this.fechaValidez = fechaValidez; }
	public EstadoProforma getEstado() { return estado; }
	public void setEstado(EstadoProforma estado) { this.estado = estado; }
	public String getObservaciones() { return observaciones; }
	public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
	public LocalDateTime getFechaAprobacion() { return fechaAprobacion; }
	public void setFechaAprobacion(LocalDateTime fechaAprobacion) { this.fechaAprobacion = fechaAprobacion; }
	public Usuario getAprobadoPor() { return aprobadoPor; }
	public void setAprobadoPor(Usuario aprobadoPor) { this.aprobadoPor = aprobadoPor; }
	public List<ProformaDetalle> getDetalles() { return detalles; }
	public void setDetalles(List<ProformaDetalle> detalles) { this.detalles = detalles; }

	public void calcularTotales() {
		this.ivaMonto = this.subtotal * (this.ivaPorcentaje / 100.0);
		this.total = this.subtotal + this.ivaMonto;
	}
}
