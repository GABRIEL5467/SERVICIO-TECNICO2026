package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;
import java.util.List;

public class OrdenServicioResponse {

	private Long id;
	private String cliente;
	private String clienteCedula;
	private String clienteTelefono;
	private String clienteEmail;
	private String clienteDireccion;
	private String descripcion;
	private String equipoTipo;
	private String equipoMarca;
	private String equipoModelo;
	private String equipoNumeroSerie;
	private String equipoAccesorios;
	private String equipoEstadoFisico;
	private boolean chkEnciende;
	private boolean chkPantallaIntacta;
	private boolean chkCarcasaSinGolpes;
	private boolean chkTornillosCompletos;
	private boolean chkClienteRespaldo;
	private String estado;
	private String usuarioEmail;
	private LocalDateTime fechaCreacion;
	private LocalDateTime fechaActualizacion;
	private String observaciones;
	private List<OrdenRepuestoResponse> repuestos;
	private String whatsappLink;

	public OrdenServicioResponse() {
	}

	public OrdenServicioResponse(Long id, String cliente, String clienteCedula, String clienteTelefono, String clienteEmail,
			String clienteDireccion, String descripcion, String equipoTipo, String equipoMarca,
			String equipoModelo, String equipoNumeroSerie, String equipoAccesorios, String equipoEstadoFisico,
			boolean chkEnciende, boolean chkPantallaIntacta, boolean chkCarcasaSinGolpes, boolean chkTornillosCompletos, boolean chkClienteRespaldo,
			String estado, String usuarioEmail, LocalDateTime fechaCreacion, LocalDateTime fechaActualizacion,
			String observaciones, List<OrdenRepuestoResponse> repuestos, String whatsappLink) {
		this.id = id;
		this.cliente = cliente;
		this.clienteCedula = clienteCedula;
		this.clienteTelefono = clienteTelefono;
		this.clienteEmail = clienteEmail;
		this.clienteDireccion = clienteDireccion;
		this.descripcion = descripcion;
		this.equipoTipo = equipoTipo;
		this.equipoMarca = equipoMarca;
		this.equipoModelo = equipoModelo;
		this.equipoNumeroSerie = equipoNumeroSerie;
		this.equipoAccesorios = equipoAccesorios;
		this.equipoEstadoFisico = equipoEstadoFisico;
		this.chkEnciende = chkEnciende;
		this.chkPantallaIntacta = chkPantallaIntacta;
		this.chkCarcasaSinGolpes = chkCarcasaSinGolpes;
		this.chkTornillosCompletos = chkTornillosCompletos;
		this.chkClienteRespaldo = chkClienteRespaldo;
		this.estado = estado;
		this.usuarioEmail = usuarioEmail;
		this.fechaCreacion = fechaCreacion;
		this.fechaActualizacion = fechaActualizacion;
		this.observaciones = observaciones;
		this.repuestos = repuestos;
		this.whatsappLink = whatsappLink;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getCliente() { return cliente; }
	public void setCliente(String cliente) { this.cliente = cliente; }
	public String getClienteCedula() { return clienteCedula; }
	public void setClienteCedula(String clienteCedula) { this.clienteCedula = clienteCedula; }
	public String getClienteTelefono() { return clienteTelefono; }
	public void setClienteTelefono(String clienteTelefono) { this.clienteTelefono = clienteTelefono; }
	public String getClienteEmail() { return clienteEmail; }
	public void setClienteEmail(String clienteEmail) { this.clienteEmail = clienteEmail; }
	public String getClienteDireccion() { return clienteDireccion; }
	public void setClienteDireccion(String clienteDireccion) { this.clienteDireccion = clienteDireccion; }
	public String getDescripcion() { return descripcion; }
	public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
	public String getEquipoTipo() { return equipoTipo; }
	public void setEquipoTipo(String equipoTipo) { this.equipoTipo = equipoTipo; }
	public String getEquipoMarca() { return equipoMarca; }
	public void setEquipoMarca(String equipoMarca) { this.equipoMarca = equipoMarca; }
	public String getEquipoModelo() { return equipoModelo; }
	public void setEquipoModelo(String equipoModelo) { this.equipoModelo = equipoModelo; }
	public String getEquipoNumeroSerie() { return equipoNumeroSerie; }
	public void setEquipoNumeroSerie(String equipoNumeroSerie) { this.equipoNumeroSerie = equipoNumeroSerie; }
	public String getEquipoAccesorios() { return equipoAccesorios; }
	public void setEquipoAccesorios(String equipoAccesorios) { this.equipoAccesorios = equipoAccesorios; }
	public String getEquipoEstadoFisico() { return equipoEstadoFisico; }
	public void setEquipoEstadoFisico(String equipoEstadoFisico) { this.equipoEstadoFisico = equipoEstadoFisico; }
	public boolean isChkEnciende() { return chkEnciende; }
	public void setChkEnciende(boolean chkEnciende) { this.chkEnciende = chkEnciende; }
	public boolean isChkPantallaIntacta() { return chkPantallaIntacta; }
	public void setChkPantallaIntacta(boolean chkPantallaIntacta) { this.chkPantallaIntacta = chkPantallaIntacta; }
	public boolean isChkCarcasaSinGolpes() { return chkCarcasaSinGolpes; }
	public void setChkCarcasaSinGolpes(boolean chkCarcasaSinGolpes) { this.chkCarcasaSinGolpes = chkCarcasaSinGolpes; }
	public boolean isChkTornillosCompletos() { return chkTornillosCompletos; }
	public void setChkTornillosCompletos(boolean chkTornillosCompletos) { this.chkTornillosCompletos = chkTornillosCompletos; }
	public boolean isChkClienteRespaldo() { return chkClienteRespaldo; }
	public void setChkClienteRespaldo(boolean chkClienteRespaldo) { this.chkClienteRespaldo = chkClienteRespaldo; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public String getUsuarioEmail() { return usuarioEmail; }
	public void setUsuarioEmail(String usuarioEmail) { this.usuarioEmail = usuarioEmail; }
	public LocalDateTime getFechaCreacion() { return fechaCreacion; }
	public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
	public LocalDateTime getFechaActualizacion() { return fechaActualizacion; }
	public void setFechaActualizacion(LocalDateTime fechaActualizacion) { this.fechaActualizacion = fechaActualizacion; }
	public String getObservaciones() { return observaciones; }
	public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
	public List<OrdenRepuestoResponse> getRepuestos() { return repuestos; }
	public void setRepuestos(List<OrdenRepuestoResponse> repuestos) { this.repuestos = repuestos; }
	public String getWhatsappLink() { return whatsappLink; }
	public void setWhatsappLink(String whatsappLink) { this.whatsappLink = whatsappLink; }
}
