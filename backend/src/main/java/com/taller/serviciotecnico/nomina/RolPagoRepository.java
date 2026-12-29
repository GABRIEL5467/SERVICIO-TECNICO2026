package com.taller.serviciotecnico.nomina;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RolPagoRepository extends JpaRepository<RolPago, Long> {
    boolean existsByPeriodoMesAndEmpleadoId(String periodoMes, Long empleadoId);
    Optional<RolPago> findByPeriodoMesAndEmpleadoId(String periodoMes, Long empleadoId);
    List<RolPago> findByPeriodoMesOrderByEmpleadoNombreAsc(String periodoMes);
    List<RolPago> findByEstadoOrderByPeriodoMesDescEmpleadoNombreAsc(String estado);
    List<RolPago> findByEmpleadoIdOrderByPeriodoMesDesc(Long empleadoId);
}
