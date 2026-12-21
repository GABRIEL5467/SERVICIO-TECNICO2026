package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.DashboardStats;
import com.taller.serviciotecnico.dto.OrdenResumenDTO;
import com.taller.serviciotecnico.dto.ProformaResumenDTO;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

	private final OrdenServicioRepository ordenRepository;
	private final RepuestoRepository repuestoRepository;
	private final ProformaRepository proformaRepository;
	private final UsuarioRepository usuarioRepository;

	public DashboardController(OrdenServicioRepository ordenRepository,
							   RepuestoRepository repuestoRepository,
							   ProformaRepository proformaRepository,
							   UsuarioRepository usuarioRepository) {
		this.ordenRepository = ordenRepository;
		this.repuestoRepository = repuestoRepository;
		this.proformaRepository = proformaRepository;
		this.usuarioRepository = usuarioRepository;
	}

	@GetMapping("/stats")
	public DashboardStats stats() {
		List<OrdenServicio> ordenes = ordenRepository.findAllWithRepuestos();
		List<Repuesto> repuestos = repuestoRepository.findAll();
		List<Proforma> proformas = proformaRepository.findAll();

		DashboardStats stats = new DashboardStats();
		stats.setTotalOrdenes(Long.valueOf(ordenes.size()));
		stats.setTotalRepuestos(Long.valueOf(repuestos.size()));
		stats.setTotalProformas(Long.valueOf(proformas.size()));
		stats.setTotalUsuarios(usuarioRepository.count());

		long ordenesActivas = ordenes.stream()
				.filter(o -> o.getEstado() == EstadoOrden.INGRESADA || o.getEstado() == EstadoOrden.EN_PROCESO)
				.count();
		stats.setOrdenesActivas(ordenesActivas);

		long ordenesTerminadas = ordenes.stream()
				.filter(o -> o.getEstado() == EstadoOrden.TERMINADA || o.getEstado() == EstadoOrden.ENTREGADA)
				.count();
		stats.setOrdenesTerminadas(ordenesTerminadas);

		long proformasAprobadas = proformas.stream()
				.filter(p -> p.getEstado() == EstadoProforma.APROBADA)
				.count();
		stats.setProformasAprobadas(proformasAprobadas);

		long repuestosBajoStock = repuestos.stream()
				.filter(r -> r.getStock() != null && r.getStock() < 5)
				.count();
		stats.setRepuestosBajoStock(repuestosBajoStock);

		Double totalVentas = proformas.stream()
				.filter(p -> p.getEstado() == EstadoProforma.APROBADA)
				.mapToDouble(Proforma::getTotal)
				.sum();
		stats.setTotalVentas(totalVentas);

		Map<String, Long> ordenesPorEstado = ordenes.stream()
				.collect(Collectors.groupingBy(
						o -> o.getEstado().name(),
						Collectors.counting()
				));
		stats.setOrdenesPorEstado(ordenesPorEstado);

		List<OrdenResumenDTO> ordenesRecientes = ordenes.stream()
				.sorted((a, b) -> {
					LocalDateTime fa = a.getFechaCreacion() != null ? a.getFechaCreacion() : LocalDateTime.MIN;
					LocalDateTime fb = b.getFechaCreacion() != null ? b.getFechaCreacion() : LocalDateTime.MIN;
					return fb.compareTo(fa);
				})
				.limit(5)
				.map(o -> new OrdenResumenDTO(o.getId(), o.getCliente(), o.getEstado().name(), o.getFechaCreacion()))
				.collect(Collectors.toList());
		stats.setOrdenesRecientes(ordenesRecientes);

		List<ProformaResumenDTO> proformasRecientes = proformas.stream()
				.sorted((a, b) -> {
					LocalDate fa = a.getFechaEmision() != null ? a.getFechaEmision() : LocalDate.MIN;
					LocalDate fb = b.getFechaEmision() != null ? b.getFechaEmision() : LocalDate.MIN;
					return fb.compareTo(fa);
				})
				.limit(5)
				.map(p -> new ProformaResumenDTO(p.getId(), p.getNumero(),
						p.getOrden() != null ? p.getOrden().getId() : null,
						p.getEstado().name(), p.getTotal(), p.getFechaEmision()))
				.collect(Collectors.toList());
		stats.setProformasRecientes(proformasRecientes);

		// Calcular ingresos mensuales de los ultimos 6 meses (ordenes TERMINADA)
		LocalDate ahora = LocalDate.now();

		// Mapa de orden_id -> total de proforma aprobada
		Map<Long, Double> proformasPorOrden = proformas.stream()
				.filter(p -> p.getEstado() == EstadoProforma.APROBADA)
				.collect(Collectors.toMap(
						p -> p.getOrden() != null ? p.getOrden().getId() : null,
						Proforma::getTotal,
						(existing, replacement) -> existing));

		List<Double> monthlyRevenue = new java.util.ArrayList<>();
		for (int i = 5; i >= 0; i--) {
			LocalDate mesObjetivo = ahora.minusMonths(i);
			Double mesTotal = ordenes.stream()
					.filter(o -> o.getEstado() == EstadoOrden.TERMINADA)
					.filter(o -> {
						LocalDateTime fecha = o.getFechaCreacion() != null ? o.getFechaCreacion() : o.getFechaActualizacion();
						if (fecha == null) return false;
						return fecha.toLocalDate().getYear() == mesObjetivo.getYear()
								&& fecha.toLocalDate().getMonthValue() == mesObjetivo.getMonthValue();
					})
					.mapToDouble(o -> {
						// Usar total de proforma aprobada si existe, sino subtotales de repuestos
						Double totalProforma = proformasPorOrden.get(o.getId());
						if (totalProforma != null) return totalProforma;
						if (o.getOrdenRepuestos() == null || o.getOrdenRepuestos().isEmpty()) return 0.0;
						return o.getOrdenRepuestos().stream()
								.mapToDouble(or -> or.getSubtotal() != null ? or.getSubtotal() : 0.0)
								.sum();
					})
					.sum();
			monthlyRevenue.add(mesTotal);
		}
		stats.setMonthlyRevenue(monthlyRevenue);

		Double totalIngresosPeriodo = monthlyRevenue.stream().mapToDouble(Double::doubleValue).sum();
		stats.setTotalIngresosPeriodo(totalIngresosPeriodo);

		return stats;
	}
}
