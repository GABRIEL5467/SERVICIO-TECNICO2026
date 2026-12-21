package com.taller.serviciotecnico.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ProformaResponse {

	private Long id;
	private String numero;
	private Long ordenId;
	private String estado;
	private Double subtotal;
	private Double ivaPorcentaje;
	private Double ivaMonto;
	private Double total;
	private Integer validezDias;
	private LocalDate fechaEmision;
	private LocalDate fechaValidez;
	private LocalDateTime fechaAprobacion;
	private String aprobadoPor;
	private String observaciones;
	private List<ProformaDetalleResponse> detalles;
	private String whatsappLink;

	public ProformaResponse() {
	}

	public ProformaResponse(Long id, String numero, Long ordenId, String estado, Double subtotal, Double ivaPorcentaje, Double ivaMonto, Double total, Integer validezDias, LocalDate fechaEmision, LocalDate fechaValidez, LocalDateTime fechaAprobacion, String aprobadoPor, String observaciones, List<ProformaDetalleResponse> detalles, String whatsappLink) {
		this.id = id;
		this.numero = numero;
		this.ordenId = ordenId;
		this.estado = estado;
		this.subtotal = subtotal;
		this.ivaPorcentaje = ivaPorcentaje;
		this.ivaMonto = ivaMonto;
		this.total = total;
		this.validezDias = validezDias;
		this.fechaEmision = fechaEmision;
		this.fechaValidez = fechaValidez;
		this.fechaAprobacion = fechaAprobacion;
		this.aprobadoPor = aprobadoPor;
		this.observaciones = observaciones;
		this.detalles = detalles;
		this.whatsappLink = whatsappLink;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getNumero() { return numero; }
	public void setNumero(String numero) { this.numero = numero; }
	public Long getOrdenId() { return ordenId; }
	public void setOrdenId(Long ordenId) { this.ordenId = ordenId; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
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
	public LocalDateTime getFechaAprobacion() { return fechaAprobacion; }
	public void setFechaAprobacion(LocalDateTime fechaAprobacion) { this.fechaAprobacion = fechaAprobacion; }
	public String getAprobadoPor() { return aprobadoPor; }
	public void setAprobadoPor(String aprobadoPor) { this.aprobadoPor = aprobadoPor; }
	public String getObservaciones() { return observaciones; }
	public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
	public List<ProformaDetalleResponse> getDetalles() { return detalles; }
	public void setDetalles(List<ProformaDetalleResponse> detalles) { this.detalles = detalles; }
	public String getWhatsappLink() { return whatsappLink; }
	public void setWhatsappLink(String whatsappLink) { this.whatsappLink = whatsappLink; }
}
