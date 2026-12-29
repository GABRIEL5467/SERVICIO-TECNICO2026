package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.Proforma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProformaRepository extends JpaRepository<Proforma, Long> {
	List<Proforma> findByOrdenId(Long ordenId);
	List<Proforma> findByOrdenIdAndEstadoIn(Long ordenId, List<EstadoProforma> estados);
	Optional<Proforma> findByNumero(String numero);
	boolean existsByNumero(String numero);

	@Query("SELECT p FROM Proforma p JOIN FETCH p.orden WHERE p.id = :id")
	Optional<Proforma> findByIdFetchOrden(@Param("id") Long id);
}
