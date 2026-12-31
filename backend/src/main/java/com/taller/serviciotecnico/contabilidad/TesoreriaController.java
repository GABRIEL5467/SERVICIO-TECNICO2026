package com.taller.serviciotecnico.contabilidad;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tesoreria/movimientos")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
public class TesoreriaController {
    private final TesoreriaService servicio;

    public TesoreriaController(TesoreriaService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String medio,
            @RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta) {
        LocalDateTime d = parseFechaInicio(desde);
        LocalDateTime h = parseFechaFin(hasta);
        return ResponseEntity.ok(servicio.listarMovimientos(buscar, tipo, estado, d, h, medio));
    }

    @PostMapping
    public ResponseEntity<?> registrar(@RequestBody Map<String, Object> request) {
        try {
            return ResponseEntity.ok(servicio.registrarMovimiento(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/anular")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> anular(@PathVariable Long id) {
        try {
            servicio.anularMovimiento(id);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private LocalDateTime parseFechaInicio(String s) {
        if (s == null || s.isBlank()) return null;
        if (s.length() == 10) return LocalDate.parse(s).atStartOfDay();
        return LocalDateTime.parse(s);
    }

    private LocalDateTime parseFechaFin(String s) {
        if (s == null || s.isBlank()) return null;
        if (s.length() == 10) return LocalDate.parse(s).atTime(LocalTime.MAX);
        return LocalDateTime.parse(s);
    }
}
