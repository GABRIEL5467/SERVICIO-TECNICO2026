package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MovimientoTesoreriaRepository extends JpaRepository<MovimientoTesoreria, Long> {
    List<MovimientoTesoreria> findByEstadoOrderByFechaRegistroDesc(String estado);
    List<MovimientoTesoreria> findByTipoAndEstadoOrderByFechaRegistroDesc(String tipo, String estado);
    boolean existsByNumeroMovimiento(String numeroMovimiento);
}
