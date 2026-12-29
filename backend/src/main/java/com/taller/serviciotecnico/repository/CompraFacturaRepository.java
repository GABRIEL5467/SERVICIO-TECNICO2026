package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.CompraFactura;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CompraFacturaRepository extends JpaRepository<CompraFactura, Long> {

	Optional<CompraFactura> findByRucProveedorAndNumeroFactura(String rucProveedor, String numeroFactura);

	boolean existsByRucProveedorAndNumeroFactura(String rucProveedor, String numeroFactura);

	Optional<CompraFactura> findByNumeroFactura(String numeroFactura);
}
