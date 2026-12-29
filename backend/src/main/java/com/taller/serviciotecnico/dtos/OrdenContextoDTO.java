package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrdenContextoDTO {

	private Long ordenId;
	private String numeroOrden;
	private String cliente;
	private String equipo;
	private String descripcion;
	private String estado;
	private LocalDateTime fechaCreacion;
	private List<DetalleContextoDTO> detalles;
	private Double subtotal;
	private Double ivaMonto;
	private Double total;
	private Boolean proformaPendiente;
	private Long proformaId;
	private String numeroProforma;

	public OrdenContextoDTO() {
	}

	public OrdenContextoDTO(Long ordenId, String numeroOrden, String cliente, String equipo, String descripcion,
			String estado, LocalDateTime fechaCreacion, List<DetalleContextoDTO> detalles, Double subtotal,
			Double ivaMonto, Double total, Boolean proformaPendiente, Long proformaId, String numeroProforma) {
		this.ordenId = ordenId;
		this.numeroOrden = numeroOrden;
		this.cliente = cliente;
		this.equipo = equipo;
		this.descripcion = descripcion;
		this.estado = estado;
		this.fechaCreacion = fechaCreacion;
		this.detalles = detalles;
		this.subtotal = subtotal;
		this.ivaMonto = ivaMonto;
		this.total = total;
		this.proformaPendiente = proformaPendiente;
		this.proformaId = proformaId;
		this.numeroProforma = numeroProforma;
	}

	public Long getOrdenId() {
		return ordenId;
	}

	public void setOrdenId(Long ordenId) {
		this.ordenId = ordenId;
	}

	public String getNumeroOrden() {
		return numeroOrden;
	}

	public void setNumeroOrden(String numeroOrden) {
		this.numeroOrden = numeroOrden;
	}

	public String getCliente() {
		return cliente;
	}

	public void setCliente(String cliente) {
		this.cliente = cliente;
	}

	public String getEquipo() {
		return equipo;
	}

	public void setEquipo(String equipo) {
		this.equipo = equipo;
	}

	public String getDescripcion() {
		return descripcion;
	}

	public void setDescripcion(String descripcion) {
		this.descripcion = descripcion;
	}

	public String getEstado() {
		return estado;
	}

	public void setEstado(String estado) {
		this.estado = estado;
	}

	public LocalDateTime getFechaCreacion() {
		return fechaCreacion;
	}

	public void setFechaCreacion(LocalDateTime fechaCreacion) {
		this.fechaCreacion = fechaCreacion;
	}

	public List<DetalleContextoDTO> getDetalles() {
		return detalles;
	}

	public void setDetalles(List<DetalleContextoDTO> detalles) {
		this.detalles = detalles;
	}

	public Double getSubtotal() {
		return subtotal;
	}

	public void setSubtotal(Double subtotal) {
		this.subtotal = subtotal;
	}

	public Double getIvaMonto() {
		return ivaMonto;
	}

	public void setIvaMonto(Double ivaMonto) {
		this.ivaMonto = ivaMonto;
	}

	public Double getTotal() {
		return total;
	}

	public void setTotal(Double total) {
		this.total = total;
	}

	public Boolean getProformaPendiente() {
		return proformaPendiente;
	}

	public void setProformaPendiente(Boolean proformaPendiente) {
		this.proformaPendiente = proformaPendiente;
	}

	public Long getProformaId() {
		return proformaId;
	}

	public void setProformaId(Long proformaId) {
		this.proformaId = proformaId;
	}

	public String getNumeroProforma() {
		return numeroProforma;
	}

	public void setNumeroProforma(String numeroProforma) {
		this.numeroProforma = numeroProforma;
	}
}
