package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.OrdenServicio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrdenServicioRepository extends JpaRepository<OrdenServicio, Long> {
	List<OrdenServicio> findAllByOrderByFechaCreacionDesc();
	List<OrdenServicio> findByUsuarioId(Long usuarioId);

	@Query("SELECT o FROM OrdenServicio o LEFT JOIN FETCH o.ordenRepuestos orr LEFT JOIN FETCH orr.repuesto")
	List<OrdenServicio> findAllWithRepuestos();

	@Query("SELECT o FROM OrdenServicio o WHERE o.clienteCedula = :cedula ORDER BY o.fechaCreacion DESC LIMIT 1")
	OrdenServicio findTopByClienteCedulaOrderByFechaCreacionDesc(String cedula);
}
