package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.RepuestoRequest;
import com.taller.serviciotecnico.dto.RepuestoResponse;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class RepuestoService {

	private final RepuestoRepository repuestoRepository;

	public RepuestoService(RepuestoRepository repuestoRepository) {
		this.repuestoRepository = repuestoRepository;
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

	@Transactional
	public RepuestoResponse crear(RepuestoRequest request) {
		if (request.getCodigo() != null && repuestoRepository.existsByCodigo(request.getCodigo())) {
			throw new IllegalArgumentException("El codigo de repuesto ya existe");
		}
		Repuesto repuesto = new Repuesto();
		repuesto.setNombre(request.getNombre());
		repuesto.setCodigo(request.getCodigo());
		repuesto.setStock(request.getStock());
		repuesto.setPrecioUnitario(request.getPrecioUnitario());
		repuesto.setDescripcion(request.getDescripcion());
		repuesto = repuestoRepository.save(repuesto);
		return toResponse(repuesto);
	}

	@Transactional
	public RepuestoResponse actualizar(Long id, RepuestoRequest request) {
		Repuesto repuesto = repuestoRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
		repuesto.setNombre(request.getNombre());
		repuesto.setCodigo(request.getCodigo());
		repuesto.setStock(request.getStock());
		repuesto.setPrecioUnitario(request.getPrecioUnitario());
		repuesto.setDescripcion(request.getDescripcion());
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

	private RepuestoResponse toResponse(Repuesto repuesto) {
		return new RepuestoResponse(
				repuesto.getId(),
				repuesto.getNombre(),
				repuesto.getCodigo(),
				repuesto.getStock(),
				repuesto.getPrecioUnitario(),
				repuesto.getDescripcion()
		);
	}
}
