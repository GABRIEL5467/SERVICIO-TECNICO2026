package com.taller.serviciotecnico.contabilidad;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/contabilidad")
public class ContabilidadController {
    private final ContabilidadService servicio;

    public ContabilidadController(ContabilidadService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/plan-cuentas")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION','TECNICO')")
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) String tipo) {
        return ResponseEntity.ok(servicio.listarPlanCuentas(buscar, tipo));
    }

    @PostMapping("/plan-cuentas")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> crear(@RequestBody CuentaContable cuenta) {
        try {
            return ResponseEntity.ok(servicio.crearCuenta(cuenta));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/contabilizar-factura/{facturaId}")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
    public ResponseEntity<?> contabilizarFactura(@PathVariable Long facturaId) {
        try {
            servicio.contabilizarFactura(facturaId);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/asientos")
    public ResponseEntity<List<Map<String, Object>>> listarAsientos(
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) String origen,
            @RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta) {
        LocalDateTime d = desde != null ? LocalDateTime.parse(desde) : null;
        LocalDateTime h = hasta != null ? LocalDateTime.parse(hasta) : null;
        return ResponseEntity.ok(servicio.listarAsientos(buscar, origen, d, h));
    }

    @GetMapping("/asientos/{id}")
    public ResponseEntity<Map<String, Object>> obtenerAsiento(@PathVariable Long id) {
        Map<String, Object> asiento = servicio.obtenerAsiento(id);
        if (asiento == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(asiento);
    }

    @PostMapping("/asientos-manuales")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> crearAsientoManual(@RequestBody Map<String, Object> request) {
        try {
            return ResponseEntity.ok(servicio.crearAsientoManual(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
