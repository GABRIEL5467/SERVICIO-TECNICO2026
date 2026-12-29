package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.facturacion.EmitirFacturaRequest;
import com.taller.serviciotecnico.facturacion.FacturaResponse;
import com.taller.serviciotecnico.facturacion.FacturaPdfService;
import com.taller.serviciotecnico.service.FacturaService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/facturas")
public class FacturaController {

	private final FacturaService facturaService;
	private final FacturaPdfService facturaPdfService;

	public FacturaController(FacturaService facturaService, FacturaPdfService facturaPdfService) {
		this.facturaService = facturaService;
		this.facturaPdfService = facturaPdfService;
	}

	@PostMapping
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public FacturaResponse emitir(@RequestBody EmitirFacturaRequest request) {
		return facturaService.toResponse(facturaService.emitirFactura(request));
	}

	@GetMapping
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public List<FacturaResponse> listar() {
		return facturaService.listar();
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public FacturaResponse obtener(@PathVariable Long id) {
		return facturaService.obtener(id);
	}

	@GetMapping("/{id}/pdf")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
		byte[] contenido = facturaPdfService.generar(id);
		return ResponseEntity.ok()
				.contentType(MediaType.APPLICATION_PDF)
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"factura-" + id + ".pdf\"")
				.body(contenido);
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<Void> anular(@PathVariable Long id) {
		facturaService.anularFactura(id);
		return ResponseEntity.noContent().build();
	}
}
