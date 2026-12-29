package com.taller.serviciotecnico.dto;

import jakarta.validation.constraints.NotBlank;

public class WebhookRequest {

	@NotBlank
	private String telefonoRemitente;

	@NotBlank
	private String mensajeTexto;

	public WebhookRequest() {
	}

	public WebhookRequest(String telefonoRemitente, String mensajeTexto) {
		this.telefonoRemitente = telefonoRemitente;
		this.mensajeTexto = mensajeTexto;
	}

	public String getTelefonoRemitente() {
		return telefonoRemitente;
	}

	public void setTelefonoRemitente(String telefonoRemitente) {
		this.telefonoRemitente = telefonoRemitente;
	}

	public String getMensajeTexto() {
		return mensajeTexto;
	}

	public void setMensajeTexto(String mensajeTexto) {
		this.mensajeTexto = mensajeTexto;
	}
}
