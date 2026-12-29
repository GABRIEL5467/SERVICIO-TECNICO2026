package com.taller.serviciotecnico.kardex;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MovimientoKardexRepository extends JpaRepository<MovimientoKardex, Long> {
	void deleteByProductoId(Long productoId);
}
