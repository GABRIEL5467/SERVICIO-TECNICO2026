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
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

@Entity
@Table(name = "producto_series", uniqueConstraints = @UniqueConstraint(name = "uk_producto_serie_numero", columnNames = "numero_serie"))
public class ProductoSerie {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "repuesto_id", nullable = false)
	private Repuesto producto;

	@NotBlank
	@Size(max = 100)
	@Column(name = "numero_serie", nullable = false, length = 100)
	private String numeroSerie;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "estado", nullable = false, length = 20)
	private EstadoProductoSerie estado = EstadoProductoSerie.DISPONIBLE;

	@Column(name = "fecha_ingreso", nullable = false)
	private LocalDateTime fechaIngreso = LocalDateTime.now();

	@Column(name = "fecha_salida")
	private LocalDateTime fechaSalida;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "proforma_detalle_id")
	private ProformaDetalle proformaDetalle;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "orden_id")
	private OrdenServicio ordenServicio;

	@Column(name = "numero_factura_compra", length = 100)
	private String numeroFacturaCompra;

	public ProductoSerie() {
	}

	public ProductoSerie(Repuesto producto, String numeroSerie) {
		this.producto = producto;
		this.numeroSerie = numeroSerie;
		this.estado = EstadoProductoSerie.DISPONIBLE;
		this.fechaIngreso = LocalDateTime.now();
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public Repuesto getProducto() { return producto; }
	public void setProducto(Repuesto producto) { this.producto = producto; }
	public String getNumeroSerie() { return numeroSerie; }
	public void setNumeroSerie(String numeroSerie) { this.numeroSerie = numeroSerie; }
	public EstadoProductoSerie getEstado() { return estado; }
	public void setEstado(EstadoProductoSerie estado) { this.estado = estado; }
	public LocalDateTime getFechaIngreso() { return fechaIngreso; }
	public void setFechaIngreso(LocalDateTime fechaIngreso) { this.fechaIngreso = fechaIngreso; }
	public LocalDateTime getFechaSalida() { return fechaSalida; }
	public void setFechaSalida(LocalDateTime fechaSalida) { this.fechaSalida = fechaSalida; }
	public ProformaDetalle getProformaDetalle() { return proformaDetalle; }
	public void setProformaDetalle(ProformaDetalle proformaDetalle) { this.proformaDetalle = proformaDetalle; }
	public OrdenServicio getOrdenServicio() { return ordenServicio; }
	public void setOrdenServicio(OrdenServicio ordenServicio) { this.ordenServicio = ordenServicio; }

	public String getNumeroFacturaCompra() { return numeroFacturaCompra; }
	public void setNumeroFacturaCompra(String numeroFacturaCompra) { this.numeroFacturaCompra = numeroFacturaCompra; }

	public boolean isDisponible() {
		return estado == EstadoProductoSerie.DISPONIBLE;
	}
}