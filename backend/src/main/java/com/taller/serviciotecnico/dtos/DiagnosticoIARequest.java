package com.taller.serviciotecnico.dto;

public class DiagnosticoIARequest {

	private String equipo;
	private String fallaCliente;
	private String observacionesRecepcion;
	private String notasTecnico;

	public DiagnosticoIARequest() {
	}

	public DiagnosticoIARequest(String equipo, String fallaCliente, String observacionesRecepcion, String notasTecnico) {
		this.equipo = equipo;
		this.fallaCliente = fallaCliente;
		this.observacionesRecepcion = observacionesRecepcion;
		this.notasTecnico = notasTecnico;
	}

	public String getEquipo() { return equipo; }
	public void setEquipo(String equipo) { this.equipo = equipo; }
	public String getFallaCliente() { return fallaCliente; }
	public void setFallaCliente(String fallaCliente) { this.fallaCliente = fallaCliente; }
	public String getObservacionesRecepcion() { return observacionesRecepcion; }
	public void setObservacionesRecepcion(String observacionesRecepcion) { this.observacionesRecepcion = observacionesRecepcion; }
	public String getNotasTecnico() { return notasTecnico; }
	public void setNotasTecnico(String notasTecnico) { this.notasTecnico = notasTecnico; }
}
