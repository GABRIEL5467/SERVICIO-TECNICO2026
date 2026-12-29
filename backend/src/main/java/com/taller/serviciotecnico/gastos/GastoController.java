package com.taller.serviciotecnico.gastos;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/gastos")
public class GastoController {
    private final GastoService gastoService;

    public GastoController(GastoService gastoService) {
        this.gastoService = gastoService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
    public Map<String, Object> listar(@RequestParam String fechaInicio, @RequestParam String fechaFin) {
        LocalDate ini = LocalDate.parse(fechaInicio);
        LocalDate fin = LocalDate.parse(fechaFin);
        List<GastoOperativo> gastos = gastoService.listar(ini, fin);
        Map<String, BigDecimal> porCategoria = new LinkedHashMap<>();
        Map<String, BigDecimal> porMetodo = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;
        for (GastoOperativo g : gastos) {
            total = total.add(g.getMonto() != null ? g.getMonto() : BigDecimal.ZERO);
            porCategoria.merge(g.getCategoria(), g.getMonto() != null ? g.getMonto() : BigDecimal.ZERO, BigDecimal::add);
            porMetodo.merge(g.getMetodoPago(), g.getMonto() != null ? g.getMonto() : BigDecimal.ZERO, BigDecimal::add);
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("gastos", gastos);
        body.put("total", total.setScale(2, java.math.RoundingMode.HALF_UP));
        body.put("porCategoria", porCategoria);
        body.put("porMetodo", porMetodo);
        return body;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
    public GastoOperativo registrar(@RequestBody GastoOperativo gasto) {
        gasto.setUsuarioRegistro(usuarioActual());
        return gastoService.registrar(gasto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> eliminar(@PathVariable Long id) {
        gastoService.eliminar(id);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private String usuarioActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated()) return auth.getName();
        return "Sistema";
    }
}