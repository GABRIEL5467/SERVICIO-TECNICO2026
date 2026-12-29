package com.taller.serviciotecnico.rma;

import com.taller.serviciotecnico.rma.GarantiaProveedorRma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface GarantiaProveedorRmaRepository extends JpaRepository<GarantiaProveedorRma, Long> {

	Optional<GarantiaProveedorRma> findByNumeroSerieImeiOriginal(String numeroSerieImeiOriginal);

	@Query("SELECT r FROM GarantiaProveedorRma r WHERE r.estadoRma = 'ENVIADO_PROVEEDOR' AND r.numeroSerieImeiOriginal = :imei")
	Optional<GarantiaProveedorRma> findAbiertoByImei(@Param("imei") String imei);

	@Query("SELECT r FROM GarantiaProveedorRma r ORDER BY r.fechaEnvioProveedor DESC")
	List<GarantiaProveedorRma> findAllOrderByFechaEnvioDesc();

	long countByEstadoRma(String estadoRma);
}
