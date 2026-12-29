package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.CierreCaja;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CierreCajaRepository extends JpaRepository<CierreCaja, Long> {

	@Query("SELECT c FROM CierreCaja c WHERE c.fechaCierre = :fecha")
	Optional<CierreCaja> findByFechaCierre(@Param("fecha") LocalDate fecha);

	@Query("SELECT c FROM CierreCaja c ORDER BY c.fechaCierre DESC, c.fechaRegistro DESC")
	List<CierreCaja> findAllOrderByFechaDesc();
}
