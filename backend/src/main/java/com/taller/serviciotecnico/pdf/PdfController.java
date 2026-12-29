package com.taller.serviciotecnico.pdf;

import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.service.ProformaService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pdf")
public class PdfController {
	private final RecepcionPdfService recepcion;
	private final ProformaPdfService proforma;
	private final ProformaService proformaService;
	public PdfController(RecepcionPdfService recepcion, ProformaPdfService proforma, ProformaService proformaService) { this.recepcion = recepcion; this.proforma = proforma; this.proformaService = proformaService; }

	@GetMapping("/recepcion/{ordenId}")
	public ResponseEntity<byte[]> recepcion(@PathVariable Long ordenId) {
		byte[] b = recepcion.generar(ordenId);
		return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=recepcion.pdf").contentType(MediaType.APPLICATION_PDF).body(b);
	}
	@GetMapping("/proforma/{proformaId}")
	public ResponseEntity<byte[]> proforma(@PathVariable Long proformaId) {
		Proforma p = proformaService.buscarPorIdConOrden(proformaId);
		String cedula = p.getOrden() != null && p.getOrden().getClienteCedula() != null
				? p.getOrden().getClienteCedula().trim().replaceAll("\\s+", "")
				: "sin-cedula";
		Long ordenId = p.getOrden() != null ? p.getOrden().getId() : p.getId();
		String filename = "proforma-PRO-" + cedula + "-ORD-" + ordenId + ".pdf";
		byte[] b = proforma.generar(proformaId);
		return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"").header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, must-revalidate").contentType(MediaType.APPLICATION_PDF).body(b);
	}
}