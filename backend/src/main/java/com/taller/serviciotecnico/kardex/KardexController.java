package com.taller.serviciotecnico.kardex;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/kardex")
public class KardexController {

    private final MovimientoKardexRepository repository;

    public KardexController(MovimientoKardexRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<MovimientoKardex> listar() {
        return repository.findAll();
    }

    @GetMapping("/pdf")
    public ResponseEntity<byte[]> pdf() {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).body(new byte[0]);
    }
}
