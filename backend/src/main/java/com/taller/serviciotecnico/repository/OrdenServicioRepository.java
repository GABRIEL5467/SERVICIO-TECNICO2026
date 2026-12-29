package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.OrdenServicio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrdenServicioRepository extends JpaRepository<OrdenServicio, Long> {

	List<OrdenServicio> findByClienteCedula(String clienteCedula);
	List<OrdenServicio> findAllByOrderByFechaCreacionDesc();
	List<OrdenServicio> findByUsuarioId(Long usuarioId);

	@Query("SELECT o FROM OrdenServicio o LEFT JOIN FETCH o.ordenRepuestos orr LEFT JOIN FETCH orr.repuesto")
	List<OrdenServicio> findAllWithRepuestos();

	@Query("SELECT o FROM OrdenServicio o WHERE o.clienteCedula = :cedula ORDER BY o.fechaCreacion DESC LIMIT 1")
	OrdenServicio findTopByClienteCedulaOrderByFechaCreacionDesc(String cedula);

@Query(value = "SELECT * FROM ordenes_servicio WHERE estado IN ('TERMINADO','ENTREGADO') AND id <> :ordenId " +
		"AND ( " +
		"  (:marca IS NOT NULL AND LOWER(equipo_marca) LIKE CONCAT('%', LOWER(:marca), '%')) " +
		"  OR (:modelo IS NOT NULL AND LOWER(equipo_modelo) LIKE CONCAT('%', LOWER(:modelo), '%')) " +
		"  OR (:falla IS NOT NULL AND LOWER(descripcion) LIKE CONCAT('%', LOWER(:falla), '%')) " +
		") " +
		"ORDER BY fecha_creacion DESC LIMIT 15", nativeQuery = true)
List<OrdenServicio> findAntecedentesSimilares(@Param("ordenId") Long ordenId,
		@Param("marca") String marca,
		@Param("modelo") String modelo,
		@Param("falla") String falla);

@Query("SELECT DISTINCT o FROM OrdenServicio o LEFT JOIN FETCH o.ordenRepuestos orr LEFT JOIN FETCH orr.repuesto WHERE o.clienteTelefono IN :telefonos")
List<OrdenServicio> findByClienteTelefonoInWithRepuestos(List<String> telefonos);

@Query("SELECT o FROM OrdenServicio o WHERE o.estado IN ('TERMINADO','ENTREGADO') ORDER BY o.fechaActualizacion ASC")
List<OrdenServicio> findAllEntregadasOrderByFechaAsc();
}
