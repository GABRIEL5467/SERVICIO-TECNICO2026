package com.taller.serviciotecnico.dto;

import java.util.List;

public class DiagnosticoIAResponse {

	private String diagnosticoFormal;
	private String mensajeWhatsapp;
	private String guiaTecnico;
	private List<String> repuestosSugeridos;

	public DiagnosticoIAResponse() {
	}

	public DiagnosticoIAResponse(String diagnosticoFormal, String mensajeWhatsapp, String guiaTecnico, List<String> repuestosSugeridos) {
		this.diagnosticoFormal = diagnosticoFormal;
		this.mensajeWhatsapp = mensajeWhatsapp;
		this.guiaTecnico = guiaTecnico;
		this.repuestosSugeridos = repuestosSugeridos;
	}

	public String getDiagnosticoFormal() { return diagnosticoFormal; }
	public void setDiagnosticoFormal(String diagnosticoFormal) { this.diagnosticoFormal = diagnosticoFormal; }
	public String getMensajeWhatsapp() { return mensajeWhatsapp; }
	public void setMensajeWhatsapp(String mensajeWhatsapp) { this.mensajeWhatsapp = mensajeWhatsapp; }
	public String getGuiaTecnico() { return guiaTecnico; }
	public void setGuiaTecnico(String guiaTecnico) { this.guiaTecnico = guiaTecnico; }
	public List<String> getRepuestosSugeridos() { return repuestosSugeridos; }
	public void setRepuestosSugeridos(List<String> repuestosSugeridos) { this.repuestosSugeridos = repuestosSugeridos; }
}
