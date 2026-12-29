package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.RepuestoRequest;
import com.taller.serviciotecnico.dto.RepuestoResponse;
import com.taller.serviciotecnico.kardex.MovimientoKardexRepository;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.util.CalculadoraErpUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class RepuestoService {

	private final RepuestoRepository repuestoRepository;
	private final ProductoSerieRepository productoSerieRepository;
	private final MovimientoKardexRepository movimientoKardexRepository;

	public RepuestoService(RepuestoRepository repuestoRepository, ProductoSerieRepository productoSerieRepository, MovimientoKardexRepository movimientoKardexRepository) {
		this.repuestoRepository = repuestoRepository;
		this.productoSerieRepository = productoSerieRepository;
		this.movimientoKardexRepository = movimientoKardexRepository;
	}

	public List<RepuestoResponse> listarTodos() {
		return repuestoRepository.findAll().stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public RepuestoResponse buscarPorId(Long id) {
		Repuesto repuesto = repuestoRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		return toResponse(repuesto);
	}

	public RepuestoResponse buscarPorNombre(String nombre) {
		Repuesto repuesto = repuestoRepository.findFirstByNombreIgnoreCase(nombre);
		if (repuesto == null) {
			return null;
		}
		return toResponse(repuesto);
	}

	@Transactional
	public RepuestoResponse crear(RepuestoRequest request) {
		Repuesto existente = repuestoRepository.findFirstByNombreIgnoreCase(request.getNombre());

		if (existente != null) {
			Integer stockExistente = existente.getStock() != null ? existente.getStock() : 0;
			Integer stockNuevo = request.getStock() != null ? request.getStock() : 0;
			Double precioExistente = existente.getPrecioUnitario() != null ? existente.getPrecioUnitario() : 0.0;
			Double precioNuevo = request.getPrecioUnitario() != null ? request.getPrecioUnitario() : 0.0;

			Integer totalStock = stockExistente + stockNuevo;
			BigDecimal costoPromedioExistente = existente.getCostoPromedio() != null
					? existente.getCostoPromedio()
					: BigDecimal.valueOf(precioExistente);
			BigDecimal costoCompraNuevo = BigDecimal.valueOf(precioNuevo);

			BigDecimal nuevoCostoPromedio = CalculadoraErpUtil.calcularNuevoCostoPromedio(
					stockExistente, costoPromedioExistente, stockNuevo, costoCompraNuevo);

			BigDecimal margen = request.getMargenRealPorcentaje() != null
					? request.getMargenRealPorcentaje()
					: new BigDecimal("25.0000");
			BigDecimal precioVentaSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(nuevoCostoPromedio, margen);
			BigDecimal precioVentaConIva = CalculadoraErpUtil.calcularPrecioConIva15(precioVentaSinIva);
			BigDecimal recargo = CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(nuevoCostoPromedio, precioVentaSinIva);

			existente.setStock(totalStock);
			existente.setPrecioUnitario(precioNuevo);
			existente.setCostoUltimaCompra(costoCompraNuevo);
			existente.setCostoPromedio(nuevoCostoPromedio);
			existente.setPrecioVentaSinIva(precioVentaSinIva);
			existente.setPrecioVentaConIva(precioVentaConIva);
			existente.setMargenRealPorcentaje(margen);
			existente.setRecargoCostoPorcentaje(recargo);
			if (request.getDescripcion() != null && !request.getDescripcion().isBlank()) {
				existente.setDescripcion(request.getDescripcion());
			}
			if (request.getProveedor() != null) existente.setProveedor(request.getProveedor());
			if (request.getNumeroFactura() != null) existente.setNumeroFactura(request.getNumeroFactura());
			existente.setRequiereSerie(request.isRequiereSerie());
			existente = repuestoRepository.save(existente);
			return toResponse(existente);
		}

		String codigo = request.getCodigo();
		if (codigo == null || codigo.isBlank()) {
			codigo = generarCodigoAutomatico(request.getNombre());
		} else if (repuestoRepository.existsByCodigo(codigo)) {
			throw new IllegalArgumentException("El codigo de repuesto ya existe");
		}

		BigDecimal costoCompra = request.getPrecioUnitario() != null
				? BigDecimal.valueOf(request.getPrecioUnitario())
				: BigDecimal.ZERO;
		BigDecimal costoPromedio = costoCompra;
		BigDecimal margen = request.getMargenRealPorcentaje() != null
				? request.getMargenRealPorcentaje()
				: new BigDecimal("25.0000");
		BigDecimal precioVentaSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(costoPromedio, margen);
		BigDecimal precioVentaConIva = CalculadoraErpUtil.calcularPrecioConIva15(precioVentaSinIva);
		BigDecimal recargo = CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(costoPromedio, precioVentaSinIva);

		Repuesto repuesto = new Repuesto();
		repuesto.setNombre(request.getNombre());
		repuesto.setCodigo(codigo);
		repuesto.setSku(request.getSku());
		repuesto.setStock(request.getStock());
		repuesto.setPrecioUnitario(request.getPrecioUnitario());
		repuesto.setDescripcion(request.getDescripcion());
		repuesto.setCostoUltimaCompra(costoCompra);
		repuesto.setCostoPromedio(costoPromedio);
		repuesto.setPrecioVentaSinIva(precioVentaSinIva);
		repuesto.setPrecioVentaConIva(precioVentaConIva);
		repuesto.setMargenRealPorcentaje(margen);
		repuesto.setRecargoCostoPorcentaje(recargo);
		repuesto.setRequiereSerie(request.isRequiereSerie());
		repuesto = repuestoRepository.save(repuesto);
		return toResponse(repuesto);
	}

	private String generarCodigoAutomatico(String nombre) {
		String prefijo = "SOP";

		List<Repuesto> existentes = repuestoRepository.findAll();
		int maxNumero = 0;
		for (Repuesto r : existentes) {
			String c = r.getCodigo();
			if (c != null && c.startsWith(prefijo)) {
				String numStr = c.substring(prefijo.length());
				try {
					int num = Integer.parseInt(numStr);
					if (num > maxNumero) maxNumero = num;
				} catch (NumberFormatException ignored) {
				}
			}
		}
		return prefijo + String.format("%04d", maxNumero + 1);
	}

	@Transactional
	public RepuestoResponse actualizar(Long id, RepuestoRequest request) {
		Repuesto repuesto = repuestoRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		repuesto.setNombre(request.getNombre());
		repuesto.setCodigo(request.getCodigo());
		repuesto.setSku(request.getSku());
		repuesto.setStock(request.getStock());
		repuesto.setPrecioUnitario(request.getPrecioUnitario());
		repuesto.setDescripcion(request.getDescripcion());
		repuesto.setRequiereSerie(request.isRequiereSerie());

		if (request.getCostoUltimaCompra() != null) {
			repuesto.setCostoUltimaCompra(request.getCostoUltimaCompra());
		}
		if (request.getCostoPromedio() != null) {
			repuesto.setCostoPromedio(request.getCostoPromedio());
		}
		if (request.getPrecioVentaSinIva() != null) {
			repuesto.setPrecioVentaSinIva(request.getPrecioVentaSinIva());
		}
		if (request.getPrecioVentaConIva() != null) {
			repuesto.setPrecioVentaConIva(request.getPrecioVentaConIva());
		}
		if (request.getMargenRealPorcentaje() != null) {
			repuesto.setMargenRealPorcentaje(request.getMargenRealPorcentaje());
		}
		if (request.getRecargoCostoPorcentaje() != null) {
			repuesto.setRecargoCostoPorcentaje(request.getRecargoCostoPorcentaje());
		}

		// Si se actualizo el precio de costo y no se envio precio de venta, recalcular desde margen
		if (request.getPrecioUnitario() != null && request.getPrecioVentaSinIva() == null) {
			BigDecimal costoPromedioActual = repuesto.getCostoPromedio() != null
					? repuesto.getCostoPromedio()
					: BigDecimal.valueOf(request.getPrecioUnitario());
			BigDecimal costoCompraNuevo = BigDecimal.valueOf(request.getPrecioUnitario());
			Integer stockActual = repuesto.getStock() != null ? repuesto.getStock() : 0;
			BigDecimal nuevoCostoPromedio = CalculadoraErpUtil.calcularNuevoCostoPromedio(
					stockActual, costoPromedioActual, 0, costoCompraNuevo);
			repuesto.setCostoPromedio(nuevoCostoPromedio);
			repuesto.setCostoUltimaCompra(costoCompraNuevo);

			BigDecimal margen = repuesto.getMargenRealPorcentaje() != null
					? repuesto.getMargenRealPorcentaje()
					: new BigDecimal("25.0000");
			BigDecimal precioVentaSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(nuevoCostoPromedio, margen);
			repuesto.setPrecioVentaSinIva(precioVentaSinIva);
			repuesto.setPrecioVentaConIva(CalculadoraErpUtil.calcularPrecioConIva15(precioVentaSinIva));
			repuesto.setRecargoCostoPorcentaje(CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(nuevoCostoPromedio, precioVentaSinIva));
		}

		repuesto = repuestoRepository.save(repuesto);
		return toResponse(repuesto);
	}

	@Transactional
	public void descontarStock(Long repuestoId, Integer cantidad) {
		Repuesto repuesto = repuestoRepository.findById(repuestoId)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		if (repuesto.getStock() == null || repuesto.getStock() < cantidad) {
			throw new IllegalArgumentException("Stock insuficiente para el repuesto: " + repuesto.getNombre());
		}
		repuesto.setStock(repuesto.getStock() - cantidad);
		repuestoRepository.save(repuesto);
	}

	@Transactional
	public void incrementarStock(Long repuestoId, Integer cantidad) {
		Repuesto repuesto = repuestoRepository.findById(repuestoId)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		repuesto.setStock(repuesto.getStock() + cantidad);
		repuestoRepository.save(repuesto);
	}

	@Transactional
	public void eliminar(Long id) {
		Repuesto repuesto = repuestoRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		movimientoKardexRepository.deleteByProductoId(id);
		productoSerieRepository.deleteByProductoId(id);
		repuestoRepository.delete(repuesto);
	}

	public RepuestoResponse toResponse(Repuesto repuesto) {
		List<String> series = null;
		if (Boolean.TRUE.equals(repuesto.isRequiereSerie())) {
			series = productoSerieRepository.findByProductoIdAndEstadoOrderByFechaIngresoAsc(repuesto.getId(), EstadoProductoSerie.DISPONIBLE)
					.stream().map(ProductoSerie::getNumeroSerie).collect(Collectors.toList());
		}
		return new RepuestoResponse(
				repuesto.getId(),
				repuesto.getNombre(),
				repuesto.getCodigo(),
				repuesto.getSku(),
				repuesto.getStock(),
				repuesto.getPrecioUnitario(),
				repuesto.getDescripcion(),
				repuesto.getProveedor(),
				repuesto.getNumeroFactura(),
				repuesto.isRequiereSerie(),
				series,
				repuesto.getCostoUltimaCompra(),
				repuesto.getCostoPromedio(),
				repuesto.getPrecioVentaSinIva(),
				repuesto.getPrecioVentaConIva(),
				repuesto.getMargenRealPorcentaje(),
				repuesto.getRecargoCostoPorcentaje(),
				repuesto.getPrecioVentaSinIva() != null && repuesto.getCostoPromedio() != null
						? repuesto.getPrecioVentaSinIva().subtract(repuesto.getCostoPromedio()) : BigDecimal.ZERO
		);
	}
}
