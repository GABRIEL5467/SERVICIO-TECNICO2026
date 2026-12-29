package com.taller.serviciotecnico.gastos;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface GastoOperativoRepository extends JpaRepository<GastoOperativo, Long> {
    List<GastoOperativo> findByFechaBetweenOrderByFechaDesc(LocalDateTime inicio, LocalDateTime fin);

    @Query("SELECT g FROM GastoOperativo g WHERE g.fecha >= :inicio AND g.fecha <= :fin ORDER BY g.fecha DESC")
    List<GastoOperativo> buscarPorRango(@Param("inicio") LocalDateTime inicio, @Param("fin") LocalDateTime fin);
}