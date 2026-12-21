package com.taller.serviciotecnico.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class DashboardStats {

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
	private List<OrdenResumenDTO> ordenesRecientes;
	private List<ProformaResumenDTO> proformasRecientes;
	private List<Double> monthlyRevenue;
	private Double totalIngresosPeriodo;

	public DashboardStats() {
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

	public List<OrdenResumenDTO> getOrdenesRecientes() { return ordenesRecientes; }
	public void setOrdenesRecientes(List<OrdenResumenDTO> ordenesRecientes) { this.ordenesRecientes = ordenesRecientes; }

	public List<ProformaResumenDTO> getProformasRecientes() { return proformasRecientes; }
	public void setProformasRecientes(List<ProformaResumenDTO> proformasRecientes) { this.proformasRecientes = proformasRecientes; }
	public List<Double> getMonthlyRevenue() { return monthlyRevenue; }
	public void setMonthlyRevenue(List<Double> monthlyRevenue) { this.monthlyRevenue = monthlyRevenue; }
	public Double getTotalIngresosPeriodo() { return totalIngresosPeriodo; }
	public void setTotalIngresosPeriodo(Double totalIngresosPeriodo) { this.totalIngresosPeriodo = totalIngresosPeriodo; }
}
