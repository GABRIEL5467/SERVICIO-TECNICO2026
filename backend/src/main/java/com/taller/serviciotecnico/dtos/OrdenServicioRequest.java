package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;
import java.util.List;

public class OrdenServicioRequest {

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
	private String observaciones;
	private List<OrdenRepuestoItemRequest> repuestos;

	public OrdenServicioRequest() {
	}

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
	public String getObservaciones() { return observaciones; }
	public void setObservaciones(String observaciones) { this.observaciones = observaciones; }
	public List<OrdenRepuestoItemRequest> getRepuestos() { return repuestos; }
	public void setRepuestos(List<OrdenRepuestoItemRequest> repuestos) { this.repuestos = repuestos; }
}
