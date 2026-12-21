package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.DiagnosticoIARequest;
import com.taller.serviciotecnico.dto.DiagnosticoIAResponse;
import com.taller.serviciotecnico.service.OllamaService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/diagnostico-ia")
public class DiagnosticoIAController {

	private final OllamaService ollamaService;

	public DiagnosticoIAController(OllamaService ollamaService) {
		this.ollamaService = ollamaService;
	}

	@PostMapping("/generar")
	public ResponseEntity<DiagnosticoIAResponse> generar(@RequestBody DiagnosticoIARequest request,
														 @AuthenticationPrincipal UserDetails userDetails) {
		DiagnosticoIAResponse respuesta = ollamaService.generarDiagnostico(request);
		return ResponseEntity.ok(respuesta);
	}
}
