package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AsientoContableRepository extends JpaRepository<AsientoContable, Long> {
    boolean existsByOrigenTipoAndOrigenId(String origenTipo, Long origenId);
    List<AsientoContable> findByOrigenTipoAndOrigenIdOrderByFechaDesc(String origenTipo, Long origenId);
    List<AsientoContable> findByOrigenTipoOrderByFechaDesc(String origenTipo);
}
