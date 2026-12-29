package com.taller.serviciotecnico.dto;

public class IaDecisionDTO {

	private String accion;
	private String idObjetivo;
	private String respuestaCliente;

	public IaDecisionDTO() {
	}

	public IaDecisionDTO(String accion, String idObjetivo, String respuestaCliente) {
		this.accion = accion;
		this.idObjetivo = idObjetivo;
		this.respuestaCliente = respuestaCliente;
	}

	public String getAccion() {
		return accion;
	}

	public void setAccion(String accion) {
		this.accion = accion;
	}

	public String getIdObjetivo() {
		return idObjetivo;
	}

	public void setIdObjetivo(String idObjetivo) {
		this.idObjetivo = idObjetivo;
	}

	public String getRespuestaCliente() {
		return respuestaCliente;
	}

	public void setRespuestaCliente(String respuestaCliente) {
		this.respuestaCliente = respuestaCliente;
	}
}
