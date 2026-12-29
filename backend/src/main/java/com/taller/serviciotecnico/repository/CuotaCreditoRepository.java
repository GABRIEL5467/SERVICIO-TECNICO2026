package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.CuotaCredito;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CuotaCreditoRepository extends JpaRepository<CuotaCredito, Long> {
    List<CuotaCredito> findByFacturaIdOrderByNumeroCuotaAsc(Long facturaId);
}
