package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.AprobarProformaConSeriesRequest;
import com.taller.serviciotecnico.dto.ProformaRequest;
import com.taller.serviciotecnico.dto.ProformaResponse;
import com.taller.serviciotecnico.service.PdfService;
import com.taller.serviciotecnico.service.ProformaService;
import com.taller.serviciotecnico.model.Proforma;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/proformas")
public class ProformaController {

	private final ProformaService proformaService;
	private final PdfService pdfService;

	public ProformaController(ProformaService proformaService, PdfService pdfService) {
		this.proformaService = proformaService;
		this.pdfService = pdfService;
	}

	@GetMapping
	public ResponseEntity<List<ProformaResponse>> listar() {
		return ResponseEntity.ok(proformaService.listarTodas());
	}

	@GetMapping("/{id}")
	public ResponseEntity<ProformaResponse> buscar(@PathVariable Long id) {
		return ResponseEntity.ok(proformaService.buscarPorId(id));
	}

	@GetMapping("/orden/{ordenId}")
	public ResponseEntity<List<ProformaResponse>> listarPorOrden(@PathVariable Long ordenId) {
		return ResponseEntity.ok(proformaService.listarPorOrden(ordenId));
	}

	@PostMapping
	public ResponseEntity<ProformaResponse> crear(@RequestBody ProformaRequest request,
												  @AuthenticationPrincipal UserDetails userDetails) {
		ProformaResponse response = proformaService.crear(request, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/{id}/aprobar")
	public ResponseEntity<ProformaResponse> aprobar(@PathVariable Long id,
													@AuthenticationPrincipal UserDetails userDetails) {
		ProformaResponse response = proformaService.aprobar(id, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/{id}/aprobar-con-series")
	public ResponseEntity<ProformaResponse> aprobarConSeries(@PathVariable Long id,
															@RequestBody AprobarProformaConSeriesRequest request,
															@AuthenticationPrincipal UserDetails userDetails) {
		ProformaResponse response = proformaService.aprobarConSeries(id, request, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@PutMapping("/{id}/rechazar")
	public ResponseEntity<ProformaResponse> rechazar(@PathVariable Long id,
													 @AuthenticationPrincipal UserDetails userDetails) {
		ProformaResponse response = proformaService.rechazar(id, userDetails.getUsername());
		return ResponseEntity.ok(response);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> eliminar(@PathVariable Long id) {
		proformaService.eliminar(id);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/{id}/pdf")
	public ResponseEntity<ByteArrayResource> pdfProforma(@PathVariable Long id) {
		Proforma proforma = proformaService.buscarPorIdConOrden(id);
		byte[] pdf = pdfService.generarProforma(proforma);

		String cedula = proforma.getOrden() != null && proforma.getOrden().getClienteCedula() != null
				? proforma.getOrden().getClienteCedula().trim().replaceAll("\\s+", "")
				: "sin-cedula";
		Long ordenId = proforma.getOrden() != null ? proforma.getOrden().getId() : proforma.getId();
		String filename = "proforma-PRO-" + cedula + "-ORD-" + ordenId + ".pdf";

		ByteArrayResource resource = new ByteArrayResource(pdf);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
				.contentType(MediaType.APPLICATION_PDF)
				.contentLength(pdf.length)
				.body(resource);
	}
}
