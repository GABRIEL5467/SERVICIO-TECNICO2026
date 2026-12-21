package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.Proforma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProformaRepository extends JpaRepository<Proforma, Long> {
	List<Proforma> findByOrdenId(Long ordenId);
	Optional<Proforma> findByNumero(String numero);
	boolean existsByNumero(String numero);
}
