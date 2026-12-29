package com.taller.serviciotecnico.nomina;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EmpleadoRepository extends JpaRepository<Empleado, Long> {
    boolean existsByCedula(String cedula);
    Optional<Empleado> findByCedula(String cedula);
    List<Empleado> findByActivoTrueOrderByNombresApellidosAsc();
    List<Empleado> findByNombresApellidosContainingIgnoreCaseOrCedulaContainingIgnoreCase(String nombres, String cedula);
}
