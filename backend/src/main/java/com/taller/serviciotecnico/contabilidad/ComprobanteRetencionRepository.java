package com.taller.serviciotecnico.contabilidad;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComprobanteRetencionRepository extends JpaRepository<ComprobanteRetencion, Long> {
    List<ComprobanteRetencion> findByEstadoOrderByFechaRegistroDesc(String estado);
    List<ComprobanteRetencion> findByTipoAndEstadoOrderByFechaRegistroDesc(String tipo, String estado);
    boolean existsByNumeroRetencion(String numeroRetencion);
}
