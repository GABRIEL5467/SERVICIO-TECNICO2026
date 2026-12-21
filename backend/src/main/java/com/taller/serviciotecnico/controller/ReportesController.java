package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.ReporteResumen;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reportes")
public class ReportesController {

	private final OrdenServicioRepository ordenRepository;
	private final RepuestoRepository repuestoRepository;
	private final ProformaRepository proformaRepository;
	private final UsuarioRepository usuarioRepository;

	public ReportesController(OrdenServicioRepository ordenRepository,
							  RepuestoRepository repuestoRepository,
							  ProformaRepository proformaRepository,
							  UsuarioRepository usuarioRepository) {
		this.ordenRepository = ordenRepository;
		this.repuestoRepository = repuestoRepository;
		this.proformaRepository = proformaRepository;
		this.usuarioRepository = usuarioRepository;
	}

	@GetMapping("/resumen")
	public ReporteResumen resumen() {
		List<OrdenServicio> ordenes = ordenRepository.findAll();
		List<Repuesto> repuestos = repuestoRepository.findAll();
		List<Proforma> proformas = proformaRepository.findAll();

		ReporteResumen reporte = new ReporteResumen();

		reporte.setTotalOrdenes(Long.valueOf(ordenes.size()));
		reporte.setTotalRepuestos(Long.valueOf(repuestos.size()));
		reporte.setTotalProformas(Long.valueOf(proformas.size()));
		reporte.setTotalUsuarios(usuarioRepository.count());

		long ordenesActivas = ordenes.stream()
				.filter(o -> o.getEstado() == EstadoOrden.INGRESADA || o.getEstado() == EstadoOrden.EN_PROCESO)
				.count();
		reporte.setOrdenesActivas(ordenesActivas);

		long ordenesTerminadas = ordenes.stream()
				.filter(o -> o.getEstado() == EstadoOrden.TERMINADA || o.getEstado() == EstadoOrden.ENTREGADA)
				.count();
		reporte.setOrdenesTerminadas(ordenesTerminadas);

		long proformasAprobadas = proformas.stream()
				.filter(p -> p.getEstado() == EstadoProforma.APROBADA)
				.count();
		reporte.setProformasAprobadas(proformasAprobadas);

		long repuestosBajoStock = repuestos.stream()
				.filter(r -> r.getStock() != null && r.getStock() < 5)
				.count();
		reporte.setRepuestosBajoStock(repuestosBajoStock);

		Double totalVentas = proformas.stream()
				.filter(p -> p.getEstado() == EstadoProforma.APROBADA)
				.mapToDouble(Proforma::getTotal)
				.sum();
		reporte.setTotalVentas(totalVentas);

		Map<String, Long> ordenesPorEstadoMap = ordenes.stream()
				.collect(Collectors.groupingBy(o -> o.getEstado().name(), Collectors.counting()));
		reporte.setOrdenesPorEstado(ordenesPorEstadoMap);

		List<ReporteResumen.OrdenPorEstado> ordenesPorEstadoList = ordenesPorEstadoMap.entrySet().stream()
				.map(e -> new ReporteResumen.OrdenPorEstado(e.getKey(), e.getValue()))
				.sorted(Comparator.comparing(ReporteResumen.OrdenPorEstado::getCantidad).reversed())
				.collect(Collectors.toList());
		reporte.setOrdenesPorEstadoList(ordenesPorEstadoList);

		Map<String, Long> proformasPorEstadoMap = proformas.stream()
				.collect(Collectors.groupingBy(p -> p.getEstado().name(), Collectors.counting()));
		reporte.setProformasPorEstado(proformasPorEstadoMap);

		List<ReporteResumen.ProformaPorEstado> proformasPorEstadoList = proformasPorEstadoMap.entrySet().stream()
				.map(e -> new ReporteResumen.ProformaPorEstado(e.getKey(), e.getValue()))
				.sorted(Comparator.comparing(ReporteResumen.ProformaPorEstado::getCantidad).reversed())
				.collect(Collectors.toList());
		reporte.setProformasPorEstadoList(proformasPorEstadoList);

		List<ReporteResumen.VentaPorMes> ventasPorMes = calcularVentasPorMes(proformas);
		reporte.setVentasPorMes(ventasPorMes);

		List<ReporteResumen.ProductoMasUsado> productosMasUsados = calcularProductosMasUsados(ordenes);
		reporte.setProductosMasUsados(productosMasUsados);

		List<ReporteResumen.OrdenReciente> ordenesRecientes = ordenes.stream()
				.sorted((a, b) -> {
					java.time.LocalDateTime fa = a.getFechaCreacion() != null ? a.getFechaCreacion() : java.time.LocalDateTime.MIN;
					java.time.LocalDateTime fb = b.getFechaCreacion() != null ? b.getFechaCreacion() : java.time.LocalDateTime.MIN;
					return fb.compareTo(fa);
				})
				.limit(10)
				.map(o -> new ReporteResumen.OrdenReciente(
						o.getId(), o.getCliente(), o.getEstado().name(),
						o.getFechaCreacion() != null ? o.getFechaCreacion().toLocalDate() : null))
				.collect(Collectors.toList());
		reporte.setOrdenesRecientes(ordenesRecientes);

		List<ReporteResumen.ProformaReciente> proformasRecientes = proformas.stream()
				.sorted((a, b) -> {
					LocalDate fa = a.getFechaEmision() != null ? a.getFechaEmision() : LocalDate.MIN;
					LocalDate fb = b.getFechaEmision() != null ? b.getFechaEmision() : LocalDate.MIN;
					return fb.compareTo(fa);
				})
				.limit(10)
				.map(p -> new ReporteResumen.ProformaReciente(
						p.getId(), p.getNumero(),
						p.getOrden() != null ? p.getOrden().getId() : null,
						p.getEstado().name(), p.getTotal(), p.getFechaEmision()))
				.collect(Collectors.toList());
		reporte.setProformasRecientes(proformasRecientes);

		LocalDate hoy = LocalDate.now();
		List<ReporteResumen.OrdenSinRetirar> ordenesSinRetirar = ordenes.stream()
				.filter(o -> o.getFechaCreacion() != null)
				.filter(o -> o.getFechaCreacion().toLocalDate().isBefore(hoy.minusDays(30)))
				.map(o -> {
					int dias = (int) java.time.temporal.ChronoUnit.DAYS.between(o.getFechaCreacion().toLocalDate(), hoy);
					return new ReporteResumen.OrdenSinRetirar(
							o.getId(), o.getCliente(), o.getEstado().name(),
							o.getFechaCreacion().toLocalDate(), dias);
				})
				.sorted((a, b) -> b.getDiasTranscurridos() - a.getDiasTranscurridos())
				.collect(Collectors.toList());
		reporte.setOrdenesSinRetirar(ordenesSinRetirar);

		return reporte;
	}

	private List<ReporteResumen.VentaPorMes> calcularVentasPorMes(List<Proforma> proformas) {
		Map<String, Double> ventasMap = new LinkedHashMap<>();
		for (Proforma p : proformas) {
			if (p.getEstado() == EstadoProforma.APROBADA && p.getFechaEmision() != null) {
				String mes = p.getFechaEmision().getYear() + "-" + String.format("%02d", p.getFechaEmision().getMonthValue());
				ventasMap.merge(mes, p.getTotal() != null ? p.getTotal() : 0.0, Double::sum);
			}
		}
		List<ReporteResumen.VentaPorMes> result = new ArrayList<>();
		ventasMap.forEach((mes, monto) -> result.add(new ReporteResumen.VentaPorMes(mes, monto)));
		result.sort(Comparator.comparing(ReporteResumen.VentaPorMes::getMes));
		return result;
	}

	private List<ReporteResumen.ProductoMasUsado> calcularProductosMasUsados(List<OrdenServicio> ordenes) {
		Map<String, Integer> productosMap = new HashMap<>();
		for (OrdenServicio o : ordenes) {
			List<OrdenRepuesto> reparos = o.getOrdenRepuestos();
			if (reparos != null) {
				for (OrdenRepuesto r : reparos) {
					String nombre = r.getRepuesto() != null ? r.getRepuesto().getNombre() : "Desconocido";
					productosMap.merge(nombre, r.getCantidad() != null ? r.getCantidad() : 0, Integer::sum);
				}
			}
		}
		return productosMap.entrySet().stream()
				.map(e -> new ReporteResumen.ProductoMasUsado(e.getKey(), e.getValue()))
				.sorted(Comparator.comparing(ReporteResumen.ProductoMasUsado::getCantidadUsada).reversed())
				.limit(10)
				.collect(Collectors.toList());
	}
}
