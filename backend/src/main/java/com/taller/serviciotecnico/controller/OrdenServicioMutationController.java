package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.OrdenServicioRequest;
import com.taller.serviciotecnico.dto.OrdenServicioResponse;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.service.OrdenServicioService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ordenes")
public class OrdenServicioMutationController {

	private final OrdenServicioService ordenService;

	public OrdenServicioMutationController(OrdenServicioService ordenService) {
		this.ordenService = ordenService;
	}

	@PostMapping
	public ResponseEntity<OrdenServicioResponse> crear(@RequestBody OrdenServicioRequest request,
													   @AuthenticationPrincipal UserDetails userDetails) {
		OrdenServicioResponse response = ordenService.crear(request, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/{id}/estado")
	public ResponseEntity<OrdenServicioResponse> actualizarEstado(@PathVariable Long id,
																  @RequestParam EstadoOrden estado,
																  @AuthenticationPrincipal UserDetails userDetails) {
		OrdenServicioResponse response = ordenService.actualizarEstado(id, estado, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/{id}")
	public ResponseEntity<OrdenServicioResponse> actualizar(@PathVariable Long id,
															@RequestBody OrdenServicioRequest request,
															@AuthenticationPrincipal UserDetails userDetails) {
		OrdenServicioResponse response = ordenService.actualizar(id, request, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> eliminar(@PathVariable Long id,
										 @AuthenticationPrincipal UserDetails userDetails) {
		ordenService.eliminar(id, userDetails.getUsername());
		return ResponseEntity.noContent().build();
	}
}
