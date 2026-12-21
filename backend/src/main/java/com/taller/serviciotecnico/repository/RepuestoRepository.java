package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.Repuesto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RepuestoRepository extends JpaRepository<Repuesto, Long> {
	boolean existsByCodigo(String codigo);
}
