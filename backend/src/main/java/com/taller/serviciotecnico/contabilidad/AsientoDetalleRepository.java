package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AsientoDetalleRepository extends JpaRepository<AsientoDetalle, Long> {
    List<AsientoDetalle> findByAsientoId(Long asientoId);
    @Query("SELECT d.cuenta.id, SUM(d.debe), SUM(d.haber), COUNT(d) FROM AsientoDetalle d GROUP BY d.cuenta.id")
    List<Object[]> saldosPorCuenta();

    @Query("SELECT d.cuenta.id, SUM(d.debe), SUM(d.haber) FROM AsientoDetalle d JOIN d.asiento a WHERE a.fecha >= :desde AND a.fecha <= :hasta GROUP BY d.cuenta.id")
    List<Object[]> saldosPorCuentaEntre(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);
}
