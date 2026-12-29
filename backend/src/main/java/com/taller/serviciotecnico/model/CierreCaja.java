package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "cierres_caja")
public class CierreCaja {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "fecha_cierre", nullable = false)
	private LocalDate fechaCierre;

	@Column(name = "efectivo_sistema", nullable = false, precision = 14, scale = 2)
	@DecimalMin("0")
	private BigDecimal efectivoSistema = BigDecimal.ZERO;

	@Column(name = "efectivo_contado", nullable = false, precision = 14, scale = 2)
	@DecimalMin("0")
	private BigDecimal efectivoContado = BigDecimal.ZERO;

	@Column(name = "diferencia", nullable = false, precision = 14, scale = 2)
	private BigDecimal diferencia = BigDecimal.ZERO;

	@Column(name = "observaciones", length = 1000)
	private String observaciones;

	@Column(name = "usuario_cierre", nullable = false, length = 100)
	private String usuarioCierre;

	@Column(name = "fecha_registro", nullable = false)
	private LocalDateTime fechaRegistro;

	public CierreCaja() {
		this.fechaRegistro = LocalDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public LocalDate getFechaCierre() {
		return fechaCierre;
	}

	public void setFechaCierre(LocalDate fechaCierre) {
		this.fechaCierre = fechaCierre;
	}

	public BigDecimal getEfectivoSistema() {
		return efectivoSistema;
	}

	public void setEfectivoSistema(BigDecimal efectivoSistema) {
		this.efectivoSistema = efectivoSistema;
	}

	public BigDecimal getEfectivoContado() {
		return efectivoContado;
	}

	public void setEfectivoContado(BigDecimal efectivoContado) {
		this.efectivoContado = efectivoContado;
	}

	public BigDecimal getDiferencia() {
		return diferencia;
	}

	public void setDiferencia(BigDecimal diferencia) {
		this.diferencia = diferencia;
	}

	public String getObservaciones() {
		return observaciones;
	}

	public void setObservaciones(String observaciones) {
		this.observaciones = observaciones;
	}

	public String getUsuarioCierre() {
		return usuarioCierre;
	}

	public void setUsuarioCierre(String usuarioCierre) {
		this.usuarioCierre = usuarioCierre;
	}

	public LocalDateTime getFechaRegistro() {
		return fechaRegistro;
	}

	public void setFechaRegistro(LocalDateTime fechaRegistro) {
		this.fechaRegistro = fechaRegistro;
	}
}
