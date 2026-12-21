package com.taller.serviciotecnico.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class ReporteResumen {

	private Long totalOrdenes;
	private Long ordenesActivas;
	private Long ordenesTerminadas;
	private Long totalRepuestos;
	private Long repuestosBajoStock;
	private Long totalProformas;
	private Long proformasAprobadas;
	private Long totalUsuarios;
	private Double totalVentas;
	private Map<String, Long> ordenesPorEstado;
	private Map<String, Long> proformasPorEstado;
	private List<OrdenPorEstado> ordenesPorEstadoList;
	private List<ProformaPorEstado> proformasPorEstadoList;
	private List<VentaPorMes> ventasPorMes;
	private List<ProductoMasUsado> productosMasUsados;
	private List<OrdenReciente> ordenesRecientes;
	private List<ProformaReciente> proformasRecientes;
	private List<OrdenSinRetirar> ordenesSinRetirar;

	public ReporteResumen() {
	}

	public Long getTotalOrdenes() { return totalOrdenes; }
	public void setTotalOrdenes(Long totalOrdenes) { this.totalOrdenes = totalOrdenes; }
	public Long getOrdenesActivas() { return ordenesActivas; }
	public void setOrdenesActivas(Long ordenesActivas) { this.ordenesActivas = ordenesActivas; }
	public Long getOrdenesTerminadas() { return ordenesTerminadas; }
	public void setOrdenesTerminadas(Long ordenesTerminadas) { this.ordenesTerminadas = ordenesTerminadas; }
	public Long getTotalRepuestos() { return totalRepuestos; }
	public void setTotalRepuestos(Long totalRepuestos) { this.totalRepuestos = totalRepuestos; }
	public Long getRepuestosBajoStock() { return repuestosBajoStock; }
	public void setRepuestosBajoStock(Long repuestosBajoStock) { this.repuestosBajoStock = repuestosBajoStock; }
	public Long getTotalProformas() { return totalProformas; }
	public void setTotalProformas(Long totalProformas) { this.totalProformas = totalProformas; }
	public Long getProformasAprobadas() { return proformasAprobadas; }
	public void setProformasAprobadas(Long proformasAprobadas) { this.proformasAprobadas = proformasAprobadas; }
	public Long getTotalUsuarios() { return totalUsuarios; }
	public void setTotalUsuarios(Long totalUsuarios) { this.totalUsuarios = totalUsuarios; }
	public Double getTotalVentas() { return totalVentas; }
	public void setTotalVentas(Double totalVentas) { this.totalVentas = totalVentas; }
	public Map<String, Long> getOrdenesPorEstado() { return ordenesPorEstado; }
	public void setOrdenesPorEstado(Map<String, Long> ordenesPorEstado) { this.ordenesPorEstado = ordenesPorEstado; }
	public Map<String, Long> getProformasPorEstado() { return proformasPorEstado; }
	public void setProformasPorEstado(Map<String, Long> proformasPorEstado) { this.proformasPorEstado = proformasPorEstado; }
	public List<OrdenPorEstado> getOrdenesPorEstadoList() { return ordenesPorEstadoList; }
	public void setOrdenesPorEstadoList(List<OrdenPorEstado> ordenesPorEstadoList) { this.ordenesPorEstadoList = ordenesPorEstadoList; }
	public List<ProformaPorEstado> getProformasPorEstadoList() { return proformasPorEstadoList; }
	public void setProformasPorEstadoList(List<ProformaPorEstado> proformasPorEstadoList) { this.proformasPorEstadoList = proformasPorEstadoList; }
	public List<VentaPorMes> getVentasPorMes() { return ventasPorMes; }
	public void setVentasPorMes(List<VentaPorMes> ventasPorMes) { this.ventasPorMes = ventasPorMes; }
	public List<ProductoMasUsado> getProductosMasUsados() { return productosMasUsados; }
	public void setProductosMasUsados(List<ProductoMasUsado> productosMasUsados) { this.productosMasUsados = productosMasUsados; }
	public List<OrdenReciente> getOrdenesRecientes() { return ordenesRecientes; }
	public void setOrdenesRecientes(List<OrdenReciente> ordenesRecientes) { this.ordenesRecientes = ordenesRecientes; }
	public List<ProformaReciente> getProformasRecientes() { return proformasRecientes; }
	public void setProformasRecientes(List<ProformaReciente> proformasRecientes) { this.proformasRecientes = proformasRecientes; }
	public List<OrdenSinRetirar> getOrdenesSinRetirar() { return ordenesSinRetirar; }
	public void setOrdenesSinRetirar(List<OrdenSinRetirar> ordenesSinRetirar) { this.ordenesSinRetirar = ordenesSinRetirar; }

	public static class OrdenPorEstado {
		private String estado;
		private Long cantidad;

		public OrdenPorEstado() {
		}

		public OrdenPorEstado(String estado, Long cantidad) {
			this.estado = estado;
			this.cantidad = cantidad;
		}

		public String getEstado() { return estado; }
		public void setEstado(String estado) { this.estado = estado; }
		public Long getCantidad() { return cantidad; }
		public void setCantidad(Long cantidad) { this.cantidad = cantidad; }
	}

	public static class ProformaPorEstado {
		private String estado;
		private Long cantidad;

		public ProformaPorEstado() {
		}

		public ProformaPorEstado(String estado, Long cantidad) {
			this.estado = estado;
			this.cantidad = cantidad;
		}

		public String getEstado() { return estado; }
		public void setEstado(String estado) { this.estado = estado; }
		public Long getCantidad() { return cantidad; }
		public void setCantidad(Long cantidad) { this.cantidad = cantidad; }
	}

	public static class VentaPorMes {
		private String mes;
		private Double monto;

		public VentaPorMes() {
		}

		public VentaPorMes(String mes, Double monto) {
			this.mes = mes;
			this.monto = monto;
		}

		public String getMes() { return mes; }
		public void setMes(String mes) { this.mes = mes; }
		public Double getMonto() { return monto; }
		public void setMonto(Double monto) { this.monto = monto; }
	}

	public static class ProductoMasUsado {
		private String nombre;
		private Integer cantidadUsada;

		public ProductoMasUsado() {
		}

		public ProductoMasUsado(String nombre, Integer cantidadUsada) {
			this.nombre = nombre;
			this.cantidadUsada = cantidadUsada;
		}

		public String getNombre() { return nombre; }
		public void setNombre(String nombre) { this.nombre = nombre; }
		public Integer getCantidadUsada() { return cantidadUsada; }
		public void setCantidadUsada(Integer cantidadUsada) { this.cantidadUsada = cantidadUsada; }
	}

	public static class OrdenReciente {
		private Long id;
		private String cliente;
		private String estado;
		private LocalDate fecha;

		public OrdenReciente() {
		}

		public OrdenReciente(Long id, String cliente, String estado, LocalDate fecha) {
			this.id = id;
			this.cliente = cliente;
			this.estado = estado;
			this.fecha = fecha;
		}

		public Long getId() { return id; }
		public void setId(Long id) { this.id = id; }
		public String getCliente() { return cliente; }
		public void setCliente(String cliente) { this.cliente = cliente; }
		public String getEstado() { return estado; }
		public void setEstado(String estado) { this.estado = estado; }
		public LocalDate getFecha() { return fecha; }
		public void setFecha(LocalDate fecha) { this.fecha = fecha; }
	}

	public static class ProformaReciente {
		private Long id;
		private String numero;
		private Long ordenId;
		private String estado;
		private Double total;
		private LocalDate fecha;

		public ProformaReciente() {
		}

		public ProformaReciente(Long id, String numero, Long ordenId, String estado, Double total, LocalDate fecha) {
			this.id = id;
			this.numero = numero;
			this.ordenId = ordenId;
			this.estado = estado;
			this.total = total;
			this.fecha = fecha;
		}

		public Long getId() { return id; }
		public void setId(Long id) { this.id = id; }
		public String getNumero() { return numero; }
		public void setNumero(String numero) { this.numero = numero; }
		public Long getOrdenId() { return ordenId; }
		public void setOrdenId(Long ordenId) { this.ordenId = ordenId; }
		public String getEstado() { return estado; }
		public void setEstado(String estado) { this.estado = estado; }
		public Double getTotal() { return total; }
		public void setTotal(Double total) { this.total = total; }
	public LocalDate getFecha() { return fecha; }
	public void setFecha(LocalDate fecha) { this.fecha = fecha; }
}

public static class OrdenSinRetirar {
	private Long id;
	private String cliente;
	private String estado;
	private LocalDate fechaCreacion;
	private Integer diasTranscurridos;

	public OrdenSinRetirar() {
	}

	public OrdenSinRetirar(Long id, String cliente, String estado, LocalDate fechaCreacion, Integer diasTranscurridos) {
		this.id = id;
		this.cliente = cliente;
		this.estado = estado;
		this.fechaCreacion = fechaCreacion;
		this.diasTranscurridos = diasTranscurridos;
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }
	public String getCliente() { return cliente; }
	public void setCliente(String cliente) { this.cliente = cliente; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public LocalDate getFechaCreacion() { return fechaCreacion; }
	public void setFechaCreacion(LocalDate fechaCreacion) { this.fechaCreacion = fechaCreacion; }
	public Integer getDiasTranscurridos() { return diasTranscurridos; }
	public void setDiasTranscurridos(Integer diasTranscurridos) { this.diasTranscurridos = diasTranscurridos; }
}
}
