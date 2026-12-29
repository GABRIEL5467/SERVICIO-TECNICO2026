package com.taller.serviciotecnico.dto;

import java.util.ArrayList;
import java.util.List;

public class EscaneoPosResponse {

	public enum TipoCoincidencia {
		SERIE_UNICA,
		SERIE_NO_DISPONIBLE,
		PRODUCTO_EXACTO,
		LISTA_FILTRADA,
		NO_ENCONTRADO
	}

	public record SerieEscaneada(Long id, String numeroSerie) {
	}

	private String tipoCoincidencia;
	private RepuestoResponse producto;
	private List<RepuestoResponse> productos = new ArrayList<>();
	private SerieEscaneada serieSeleccionada;
	private String mensaje;

	public EscaneoPosResponse() {
	}

	public static EscaneoPosResponse de(String tipoCoincidencia) {
		EscaneoPosResponse r = new EscaneoPosResponse();
		r.tipoCoincidencia = tipoCoincidencia;
		return r;
	}

	public static EscaneoPosResponse serieUnica(RepuestoResponse producto, SerieEscaneada serie) {
		EscaneoPosResponse r = de(TipoCoincidencia.SERIE_UNICA.name());
		r.producto = producto;
		r.serieSeleccionada = serie;
		return r;
	}

	public static EscaneoPosResponse serieNoDisponible(RepuestoResponse producto, String mensaje) {
		EscaneoPosResponse r = de(TipoCoincidencia.SERIE_NO_DISPONIBLE.name());
		r.producto = producto;
		r.mensaje = mensaje;
		return r;
	}

	public static EscaneoPosResponse productoExacto(RepuestoResponse producto) {
		EscaneoPosResponse r = de(TipoCoincidencia.PRODUCTO_EXACTO.name());
		r.producto = producto;
		return r;
	}

	public static EscaneoPosResponse listaFiltrada(List<RepuestoResponse> productos) {
		EscaneoPosResponse r = de(TipoCoincidencia.LISTA_FILTRADA.name());
		r.productos = productos != null ? productos : new ArrayList<>();
		return r;
	}

	public static EscaneoPosResponse noEncontrado(String mensaje) {
		EscaneoPosResponse r = de(TipoCoincidencia.NO_ENCONTRADO.name());
		r.mensaje = mensaje;
		return r;
	}

	public String getTipoCoincidencia() { return tipoCoincidencia; }
	public void setTipoCoincidencia(String tipoCoincidencia) { this.tipoCoincidencia = tipoCoincidencia; }
	public RepuestoResponse getProducto() { return producto; }
	public void setProducto(RepuestoResponse producto) { this.producto = producto; }
	public List<RepuestoResponse> getProductos() { return productos; }
	public void setProductos(List<RepuestoResponse> productos) { this.productos = productos != null ? productos : new ArrayList<>(); }
	public SerieEscaneada getSerieSeleccionada() { return serieSeleccionada; }
	public void setSerieSeleccionada(SerieEscaneada serieSeleccionada) { this.serieSeleccionada = serieSeleccionada; }
	public String getMensaje() { return mensaje; }
	public void setMensaje(String mensaje) { this.mensaje = mensaje; }
}