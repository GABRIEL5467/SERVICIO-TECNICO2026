package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.RepuestoRequest;
import com.taller.serviciotecnico.dto.RepuestoResponse;
import com.taller.serviciotecnico.service.RepuestoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/repuestos")
public class RepuestoController {

	private final RepuestoService repuestoService;

	public RepuestoController(RepuestoService repuestoService) {
		this.repuestoService = repuestoService;
	}

	@GetMapping
	public ResponseEntity<List<RepuestoResponse>> listar() {
		return ResponseEntity.ok(repuestoService.listarTodos());
	}

	@GetMapping("/{id}")
	public ResponseEntity<RepuestoResponse> buscar(@PathVariable Long id) {
		return ResponseEntity.ok(repuestoService.buscarPorId(id));
	}

	@PostMapping
	public ResponseEntity<RepuestoResponse> crear(@RequestBody RepuestoRequest request) {
		return ResponseEntity.ok(repuestoService.crear(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<RepuestoResponse> actualizar(@PathVariable Long id, @RequestBody RepuestoRequest request) {
		return ResponseEntity.ok(repuestoService.actualizar(id, request));
	}
}
