package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.AgregarSeriesRequest;
import com.taller.serviciotecnico.dto.CompraFacturaResponse;
import com.taller.serviciotecnico.dto.EscaneoPosResponse;
import com.taller.serviciotecnico.dto.IngresoFacturaRequest;
import com.taller.serviciotecnico.dto.IngresoFacturaResponse;
import com.taller.serviciotecnico.dto.IngresoMasivoRequest;
import com.taller.serviciotecnico.dto.ProductoSerieResponse;
import com.taller.serviciotecnico.service.InventarioService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/inventario")
public class InventarioController {

	private final InventarioService inventarioService;

	public InventarioController(InventarioService inventarioService) {
		this.inventarioService = inventarioService;
	}

	@GetMapping("/siguiente-codigo")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<java.util.Map<String, String>> siguienteCodigo() {
		return ResponseEntity.ok(java.util.Map.of("siguienteCodigo", inventarioService.generarSiguienteCodigoInterno()));
	}

	@GetMapping("/pos/escanear")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<EscaneoPosResponse> escanear(@RequestParam(value = "termino", required = false) String termino) {
		return ResponseEntity.ok(inventarioService.escanearTermino(termino));
	}

	@GetMapping("/productos/{productoId}/series-disponibles")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<List<ProductoSerieResponse>> seriesDisponibles(@PathVariable Long productoId) {
		return ResponseEntity.ok(inventarioService.listarSeriesDisponibles(productoId));
	}

	@GetMapping("/series/buscar")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<ProductoSerieResponse> buscarSerie(@RequestParam String codigo, @RequestParam Long productoId) {
		return ResponseEntity.ok(inventarioService.buscarSerieDisponible(codigo, productoId));
	}

	@GetMapping("/series/buscar-imai")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<java.util.List<ProductoSerieResponse>> buscarSerieGlobal(@RequestParam String codigo) {
		return ResponseEntity.ok(inventarioService.buscarSerieGlobal(codigo));
	}

	@PostMapping("/productos/{productoId}/series")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<List<ProductoSerieResponse>> agregarSeries(@PathVariable Long productoId,
			@RequestBody AgregarSeriesRequest request) {
		return ResponseEntity.ok(inventarioService.agregarSeries(productoId, request.numerosSerie()));
	}

	@PostMapping("/ingreso-masivo-factura")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<String> ingresoMasivoFactura(@RequestBody IngresoMasivoRequest request) {
		inventarioService.procesarIngresoFactura(request);
		return ResponseEntity.ok("OK");
	}

	@PostMapping("/ingresar-factura")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<IngresoFacturaResponse> ingresarFactura(@RequestBody IngresoFacturaRequest request,
			@AuthenticationPrincipal UserDetails userDetails) {
		IngresoFacturaResponse response = inventarioService.procesarIngresoFactura(request);
		return ResponseEntity.ok(response);
	}

	@GetMapping("/facturas-compra")
	@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
	public ResponseEntity<List<CompraFacturaResponse>> listarFacturasCompra() {
		return ResponseEntity.ok(inventarioService.listarFacturasCompra());
	}

	@DeleteMapping("/facturas-compra/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<String> anularFacturaCompra(@PathVariable Long id) {
		inventarioService.anularIngresoFactura(id);
		return ResponseEntity.ok("Factura anulada correctamente");
	}
}
