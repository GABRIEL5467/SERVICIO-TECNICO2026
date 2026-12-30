package com.taller.serviciotecnico.contabilidad;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/contabilidad")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR')")
public class CierreAnualController {
    private final PeriodoContableService service;
    public CierreAnualController(PeriodoContableService service) { this.service = service; }

    @PostMapping("/cierre-anual/{anio}")
    public ResponseEntity<?> cierreAnual(@PathVariable int anio, @RequestBody(required = false) Map<String, Object> body) {
        String usuario = body != null && body.get("usuario") != null ? body.get("usuario").toString() : "admin";
        try {
            return ResponseEntity.ok(service.cierreAnual(anio, usuario));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
