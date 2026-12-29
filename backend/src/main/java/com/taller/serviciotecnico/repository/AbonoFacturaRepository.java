package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.AbonoFactura;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AbonoFacturaRepository extends JpaRepository<AbonoFactura, Long> {
    List<AbonoFactura> findByFacturaIdOrderByFechaAbonoDesc(Long facturaId);
    List<AbonoFactura> findByFechaAbonoBetween(LocalDateTime inicio, LocalDateTime fin);
}
