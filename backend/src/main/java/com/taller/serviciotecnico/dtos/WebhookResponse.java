package com.taller.serviciotecnico.dto;

public class WebhookResponse {

	private boolean procesado;
	private String telefonoRemitente;
	private String accion;
	private String respuestaCliente;

	public WebhookResponse() {
	}

	public WebhookResponse(boolean procesado, String telefonoRemitente, String accion, String respuestaCliente) {
		this.procesado = procesado;
		this.telefonoRemitente = telefonoRemitente;
		this.accion = accion;
		this.respuestaCliente = respuestaCliente;
	}

	public boolean isProcesado() {
		return procesado;
	}

	public void setProcesado(boolean procesado) {
		this.procesado = procesado;
	}

	public String getTelefonoRemitente() {
		return telefonoRemitente;
	}

	public void setTelefonoRemitente(String telefonoRemitente) {
		this.telefonoRemitente = telefonoRemitente;
	}

	public String getAccion() {
		return accion;
	}

	public void setAccion(String accion) {
		this.accion = accion;
	}

	public String getRespuestaCliente() {
		return respuestaCliente;
	}

	public void setRespuestaCliente(String respuestaCliente) {
		this.respuestaCliente = respuestaCliente;
	}
}
