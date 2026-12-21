package com.taller.serviciotecnico.controller;

import java.util.Map;
import com.taller.serviciotecnico.dto.ClienteBuscadoResponse;
import com.taller.serviciotecnico.service.OrdenServicioService;
import com.taller.serviciotecnico.service.PdfService;
import com.taller.serviciotecnico.service.EmailService;
import com.taller.serviciotecnico.model.OrdenServicio;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ordenes")
public class OrdenServicioController {

	private final OrdenServicioService ordenService;
	private final PdfService pdfService;
	private final EmailService emailService;

	public OrdenServicioController(OrdenServicioService ordenService,
								   PdfService pdfService,
								   EmailService emailService) {
		this.ordenService = ordenService;
		this.pdfService = pdfService;
		this.emailService = emailService;
	}

	@GetMapping
	public ResponseEntity<?> listar(@AuthenticationPrincipal UserDetails userDetails) {
		return ResponseEntity.ok(ordenService.listarTodas());
	}

	@GetMapping("/{id}")
	public ResponseEntity<?> buscar(@PathVariable Long id) {
		return ResponseEntity.ok(ordenService.buscarPorId(id));
	}

	@GetMapping("/cliente/buscar")
	public ResponseEntity<ClienteBuscadoResponse> buscarCliente(@RequestParam String cedula) {
		ClienteBuscadoResponse cliente = ordenService.buscarClientePorCedula(cedula);
		return ResponseEntity.ok(cliente);
	}

	@GetMapping("/{id}/pdf")
	public ResponseEntity<ByteArrayResource> pdfRecepcion(@PathVariable Long id) {
		OrdenServicio orden = ordenService.buscarPorIdInternal(id);
		byte[] pdf = pdfService.generarComprobanteRecepcion(orden);

		ByteArrayResource resource = new ByteArrayResource(pdf);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=recepcion-orden-" + id + ".pdf")
				.contentType(MediaType.APPLICATION_PDF)
				.contentLength(pdf.length)
				.body(resource);
	}

	@PostMapping("/{id}/enviar-pdf")
	public ResponseEntity<?> enviarPdf(@PathVariable Long id) {
		OrdenServicio orden = ordenService.buscarPorIdInternal(id);
		if (orden.getClienteEmail() == null || orden.getClienteEmail().isBlank()) {
			return ResponseEntity.badRequest().body(Map.of("message", "El cliente no tiene email registrado"));
		}
		byte[] pdf = pdfService.generarComprobanteRecepcion(orden);
		emailService.enviarPdfOrden(orden, pdf);
		return ResponseEntity.ok(Map.of("message", "PDF enviado por email a " + orden.getClienteEmail()));
	}
}
