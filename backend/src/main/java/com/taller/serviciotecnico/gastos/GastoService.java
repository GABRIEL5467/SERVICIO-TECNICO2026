package com.taller.serviciotecnico.gastos;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Service
public class GastoService {
    private final GastoOperativoRepository repository;

    public GastoService(GastoOperativoRepository repository) {
        this.repository = repository;
    }

    public List<GastoOperativo> listar(LocalDate inicio, LocalDate fin) {
        LocalDateTime i = inicio.atStartOfDay();
        LocalDateTime f = fin.atTime(LocalTime.MAX);
        return repository.findByFechaBetweenOrderByFechaDesc(i, f);
    }

    @Transactional
    public GastoOperativo registrar(GastoOperativo gasto) {
        if (gasto.getFecha() == null) gasto.setFecha(LocalDateTime.now());
        if (gasto.getMonto() == null) gasto.setMonto(BigDecimal.ZERO);
        return repository.save(gasto);
    }

    @Transactional
    public void eliminar(Long id) {
        repository.deleteById(id);
    }

    public BigDecimal totalPorMetodo(LocalDate fecha, String metodo) {
        LocalDateTime inicio = fecha.atStartOfDay();
        LocalDateTime fin = fecha.atTime(LocalTime.MAX);
        return repository.findByFechaBetweenOrderByFechaDesc(inicio, fin).stream()
                .filter(g -> metodo.equalsIgnoreCase(g.getMetodoPago()))
                .map(GastoOperativo::getMonto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public List<GastoOperativo> delDia(LocalDate fecha) {
        LocalDateTime inicio = fecha.atStartOfDay();
        LocalDateTime fin = fecha.atTime(LocalTime.MAX);
        return repository.findByFechaBetweenOrderByFechaDesc(inicio, fin);
    }
}