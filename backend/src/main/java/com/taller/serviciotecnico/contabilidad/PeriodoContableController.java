package com.taller.serviciotecnico.contabilidad;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/contabilidad/periodos")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR')")
public class PeriodoContableController {
    private final PeriodoContableService service;
    public PeriodoContableController(PeriodoContableService service) { this.service = service; }

    @GetMapping
    public ResponseEntity<?> listar() {
        return ResponseEntity.ok(service.listar());
    }

    @PostMapping("/{periodo}/cerrar")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR')")
    public ResponseEntity<?> cerrar(@PathVariable String periodo, @RequestBody(required = false) Map<String, Object> body) {
        String usuario = body != null && body.get("usuario") != null ? body.get("usuario").toString() : "admin";
        String obs = body != null && body.get("observacion") != null ? body.get("observacion").toString() : "";
        try {
            return ResponseEntity.ok(service.cerrar(periodo, usuario, obs));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{periodo}/reabrir")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> reabrir(@PathVariable String periodo, @RequestBody(required = false) Map<String, Object> body) {
        String obs = body != null && body.get("observacion") != null ? body.get("observacion").toString() : "Reapertura administrativa";
        try {
            return ResponseEntity.ok(service.reabrir(periodo, obs));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/cierre-anual/{anio}")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR')")
    public ResponseEntity<?> cierreAnual(@PathVariable int anio, @RequestBody(required = false) Map<String, Object> body) {
        String usuario = body != null && body.get("usuario") != null ? body.get("usuario").toString() : "admin";
        try {
            return ResponseEntity.ok(service.cierreAnual(anio, usuario));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
