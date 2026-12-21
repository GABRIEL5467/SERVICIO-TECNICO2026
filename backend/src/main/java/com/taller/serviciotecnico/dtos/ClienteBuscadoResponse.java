package com.taller.serviciotecnico.dto;

public class ClienteBuscadoResponse {

	private String cliente;
	private String clienteCedula;
	private String clienteTelefono;
	private String clienteEmail;
	private String clienteDireccion;
	private boolean encontrado;

	public ClienteBuscadoResponse() {
	}

	public ClienteBuscadoResponse(String cliente, String clienteCedula, String clienteTelefono,
			String clienteEmail, String clienteDireccion, boolean encontrado) {
		this.cliente = cliente;
		this.clienteCedula = clienteCedula;
		this.clienteTelefono = clienteTelefono;
		this.clienteEmail = clienteEmail;
		this.clienteDireccion = clienteDireccion;
		this.encontrado = encontrado;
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
	public boolean isEncontrado() { return encontrado; }
	public void setEncontrado(boolean encontrado) { this.encontrado = encontrado; }
}
