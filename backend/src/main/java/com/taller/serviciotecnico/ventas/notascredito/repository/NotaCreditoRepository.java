package com.taller.serviciotecnico.ventas.notascredito.repository;

import com.taller.serviciotecnico.ventas.notascredito.model.NotaCredito;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface NotaCreditoRepository extends JpaRepository<NotaCredito, Long> {

    @Query(value = "SELECT secuencial FROM notas_credito WHERE establecimiento = :e AND punto_emision = :p", nativeQuery = true)
    List<String> findSecuenciales(@Param("e") String e, @Param("p") String p);

    Optional<NotaCredito> findByNumeroNotaCredito(String numeroNotaCredito);

    List<NotaCredito> findByFechaEmisionBetween(java.time.LocalDateTime inicio, java.time.LocalDateTime fin);
}
