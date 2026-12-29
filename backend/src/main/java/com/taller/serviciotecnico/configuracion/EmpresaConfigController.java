package com.taller.serviciotecnico.configuracion;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracion/empresa")
public class EmpresaConfigController {
    private final EmpresaConfigService service;

    public EmpresaConfigController(EmpresaConfigService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<EmpresaConfig> get() {
        return ResponseEntity.ok(service.get());
    }

    @PutMapping
    public ResponseEntity<EmpresaConfig> update(@RequestBody EmpresaConfig c) {
        return ResponseEntity.ok(service.save(c));
    }
}
