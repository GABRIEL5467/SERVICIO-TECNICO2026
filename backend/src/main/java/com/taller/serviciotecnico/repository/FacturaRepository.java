package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.Factura;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FacturaRepository extends JpaRepository<Factura, Long> {

	@Query(value = "SELECT secuencial FROM facturas WHERE establecimiento = :e AND punto_emision = :p", nativeQuery = true)
	java.util.List<String> findSecuenciales(@Param("e") String e, @Param("p") String p);

	@Query(value = "SELECT f.* FROM facturas f WHERE f.cliente_id = :clienteId AND f.estado_factura <> 'ANULADA' ORDER BY f.fecha_emision DESC", nativeQuery = true)
	List<Factura> findByClienteIdNotAnuladas(@Param("clienteId") Long clienteId);

	@Query(value = "SELECT f.* FROM facturas f WHERE f.estado_factura <> 'ANULADA' AND f.series_imeis_vendidos LIKE CONCAT('%', :serie, '%') ORDER BY f.fecha_emision DESC", nativeQuery = true)
	List<Factura> findBySerieImei(@Param("serie") String serie);
    List<Factura> findByFechaEmisionBetween(java.time.LocalDateTime inicio, java.time.LocalDateTime fin);
	Optional<Factura> findByNumeroFacturaCompleto(String numeroFacturaCompleto);
}
