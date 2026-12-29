package com.taller.serviciotecnico.reportes;

import com.taller.serviciotecnico.reportes.ComisionesService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reportes")
public class ComisionesController {
    private final ComisionesService comisionesService;

    public ComisionesController(ComisionesService comisionesService) {
        this.comisionesService = comisionesService;
    }

    @GetMapping("/comisiones-tecnicos")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public List<ComisionesService.ComisionTecnico> comisiones(
            @RequestParam String fechaInicio,
            @RequestParam String fechaFin,
            @RequestParam(defaultValue = "30") BigDecimal porcentaje) {
        return comisionesService.calcular(LocalDate.parse(fechaInicio), LocalDate.parse(fechaFin), porcentaje);
    }
}
