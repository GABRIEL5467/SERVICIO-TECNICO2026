package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class ProformaResumenDTO {

	private Long id;
	private String numero;
	private Long ordenId;
	private String estado;
	private Double total;
	private LocalDate fechaEmision;

	public ProformaResumenDTO() {
	}

	public ProformaResumenDTO(Long id, String numero, Long ordenId, String estado, Double total, LocalDate fechaEmision) {
		this.id = id;
		this.numero = numero;
		this.ordenId = ordenId;
		this.estado = estado;
		this.total = total;
		this.fechaEmision = fechaEmision;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getNumero() { return numero; }
	public void setNumero(String numero) { this.numero = numero; }
	public Long getOrdenId() { return ordenId; }
	public void setOrdenId(Long ordenId) { this.ordenId = ordenId; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public Double getTotal() { return total; }
	public void setTotal(Double total) { this.total = total; }
	public LocalDate getFechaEmision() { return fechaEmision; }
	public void setFechaEmision(LocalDate fechaEmision) { this.fechaEmision = fechaEmision; }
}
