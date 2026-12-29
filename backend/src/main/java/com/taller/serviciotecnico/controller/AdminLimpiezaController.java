package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.service.AdminLimpiezaService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminLimpiezaController {

    private final AdminLimpiezaService adminLimpiezaService;

    public AdminLimpiezaController(AdminLimpiezaService adminLimpiezaService) {
        this.adminLimpiezaService = adminLimpiezaService;
    }

    @PostMapping("/reiniciar-datos-prueba")
    public ResponseEntity<?> reiniciarDatosPrueba(@RequestBody Map<String, String> body) {
        String confirmacionTexto = body != null ? body.get("confirmacionTexto") : null;
        try {
            Map<String, Object> resultado = adminLimpiezaService.reiniciarDatosPrueba(confirmacionTexto);
            return ResponseEntity.ok(resultado);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}