package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.Repuesto;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface RepuestoRepository extends JpaRepository<Repuesto, Long> {
	boolean existsByCodigo(String codigo);
	boolean existsByNombreIgnoreCase(String nombre);
	Repuesto findByNombreIgnoreCase(String nombre);
	Repuesto findFirstByNombreIgnoreCase(String nombre);
	Optional<Repuesto> findByCodigoIgnoreCase(String codigo);
	List<Repuesto> findBySkuIgnoreCase(String sku);
	List<Repuesto> findByNombreContainingIgnoreCase(String nombre);
	Optional<Repuesto> findTopByCodigoStartingWithOrderByCodigoDesc(String prefix);
	List<Repuesto> findByNumeroFactura(String numeroFactura);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT r FROM Repuesto r WHERE r.id = :id")
	Optional<Repuesto> findByIdForUpdate(@Param("id") Long id);
}