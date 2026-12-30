package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PeriodoContableRepository extends JpaRepository<PeriodoContable, Long> {
    Optional<PeriodoContable> findByPeriodo(String periodo);
    boolean existsByPeriodoAndEstado(String periodo, String estado);
}
