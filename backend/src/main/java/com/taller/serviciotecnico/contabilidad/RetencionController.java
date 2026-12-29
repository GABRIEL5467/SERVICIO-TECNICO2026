package com.taller.serviciotecnico.contabilidad;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/contabilidad/retenciones")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
public class RetencionController {
    private final RetencionService servicio;

    public RetencionController(RetencionService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta) {
        LocalDateTime d = parseFecha(desde);
        LocalDateTime h = parseFecha(hasta);
        return ResponseEntity.ok(servicio.listarRetenciones(buscar, estado, tipo, d, h));
    }

    @PostMapping
    public ResponseEntity<?> registrar(@RequestBody Map<String, Object> request) {
        try {
            return ResponseEntity.ok(servicio.registrarRetencion(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/anular")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> anular(@PathVariable Long id) {
        try {
            servicio.anularRetencion(id);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private LocalDateTime parseFecha(String s) {
        if (s == null || s.isBlank()) return null;
        return LocalDateTime.parse(s);
    }
}
