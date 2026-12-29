package com.taller.serviciotecnico.postventa.controller;

import com.taller.serviciotecnico.postventa.dto.MantenimientoPreventivoListadoDTO;
import com.taller.serviciotecnico.postventa.dto.MantenimientoPreventivoResumenDTO;
import com.taller.serviciotecnico.postventa.dto.RecordatorioMantenimientoRequest;
import com.taller.serviciotecnico.postventa.dto.RecordatorioMantenimientoResponse;
import com.taller.serviciotecnico.postventa.service.MantenimientoPreventivoService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/postventa/mantenimiento-preventivo")
@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
public class MantenimientoPreventivoController {

	private final MantenimientoPreventivoService service;

	public MantenimientoPreventivoController(MantenimientoPreventivoService service) {
		this.service = service;
	}

	@GetMapping("/resumen")
	public ResponseEntity<MantenimientoPreventivoResumenDTO> resumen() {
		return ResponseEntity.ok(service.resumen());
	}

	@GetMapping("/listado")
	public ResponseEntity<List<MantenimientoPreventivoListadoDTO>> listado(@RequestParam(defaultValue = "6") Integer meses) {
		return ResponseEntity.ok(service.listado(meses));
	}

	@PostMapping("/generar-recordatorio")
	public ResponseEntity<RecordatorioMantenimientoResponse> generarRecordatorio(@RequestBody RecordatorioMantenimientoRequest request) {
		return ResponseEntity.ok(service.generarRecordatorio(request));
	}

	@PostMapping("/marcar-enviado/{ordenId}")
	public ResponseEntity<Void> marcarEnviado(@PathVariable Long ordenId) {
		service.marcarEnviado(ordenId);
		return ResponseEntity.ok().build();
	}

	@PostMapping("/descartar/{ordenId}")
	public ResponseEntity<Void> descartar(@PathVariable Long ordenId) {
		service.descartar(ordenId);
		return ResponseEntity.ok().build();
	}
}
