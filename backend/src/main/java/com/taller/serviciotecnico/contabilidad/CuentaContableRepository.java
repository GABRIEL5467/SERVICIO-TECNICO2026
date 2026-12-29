package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CuentaContableRepository extends JpaRepository<CuentaContable, Long> {
    boolean existsByCodigo(String codigo);
    List<CuentaContable> findByActivaTrueOrderByCodigoAsc();
    List<CuentaContable> findByActivaTrueAndTipoOrderByCodigoAsc(String tipo, org.springframework.data.domain.Sort sort);
    List<CuentaContable> findByCodigoContainingOrderByCodigoAsc(String codigo);
    Optional<CuentaContable> findByCodigo(String codigo);
}
