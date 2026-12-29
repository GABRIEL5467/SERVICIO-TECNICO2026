package com.taller.serviciotecnico.rma.controller;

import com.taller.serviciotecnico.rma.dto.ImeiBusquedaResponse;
import com.taller.serviciotecnico.rma.dto.RmaListadoDTO;
import com.taller.serviciotecnico.rma.dto.RmaPanelResponse;
import com.taller.serviciotecnico.rma.dto.RmaRegistroRequest;
import com.taller.serviciotecnico.rma.dto.RmaRegistroResponse;
import com.taller.serviciotecnico.rma.dto.RmaResolucionRequest;
import com.taller.serviciotecnico.rma.dto.RmaResolucionResponse;
import com.taller.serviciotecnico.rma.service.RmaProveedorService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rma")
@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
public class RmaProveedorController {

	private final RmaProveedorService service;

	public RmaProveedorController(RmaProveedorService service) {
		this.service = service;
	}

	@GetMapping("/buscar-imei/{imei}")
	public ResponseEntity<ImeiBusquedaResponse> buscarImei(@PathVariable String imei,
														   @AuthenticationPrincipal UserDetails userDetails) {
		ImeiBusquedaResponse data = service.buscarImei(imei);
		return ResponseEntity.ok(data);
	}

	@PostMapping("/registrar-envio")
	public ResponseEntity<RmaRegistroResponse> registrarEnvio(@RequestBody RmaRegistroRequest request,
															  @AuthenticationPrincipal UserDetails userDetails) {
		String usuario = userDetails != null ? userDetails.getUsername() : "sistema";
		RmaRegistroResponse response = service.registrarEnvio(request, usuario);
		return ResponseEntity.ok(response);
	}

	@PostMapping("/{id}/resolver")
	public ResponseEntity<RmaResolucionResponse> resolver(@PathVariable Long id,
														  @RequestBody RmaResolucionRequest request,
														  @AuthenticationPrincipal UserDetails userDetails) {
		String usuario = userDetails != null ? userDetails.getUsername() : "sistema";
		RmaResolucionResponse response = service.resolver(id, request, usuario);
		return ResponseEntity.ok(response);
	}

	@GetMapping("")
	public ResponseEntity<RmaPanelResponse> listado() {
		RmaPanelResponse panel = new RmaPanelResponse(service.obtenerKpis(), service.listado());
		return ResponseEntity.ok(panel);
	}
}
