package com.taller.serviciotecnico.repository;

import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.ProductoSerie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

public interface ProductoSerieRepository extends JpaRepository<ProductoSerie, Long> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT s FROM ProductoSerie s WHERE s.id = :id")
	Optional<ProductoSerie> findByIdForUpdate(@Param("id") Long id);

	@Query("SELECT s FROM ProductoSerie s WHERE s.producto.id = :productoId AND s.estado = :estado ORDER BY s.fechaIngreso ASC, s.id ASC")
	List<ProductoSerie> findByProductoIdAndEstadoOrderByFechaIngresoAsc(@Param("productoId") Long productoId, @Param("estado") EstadoProductoSerie estado);

	@Query("SELECT COUNT(s) FROM ProductoSerie s WHERE s.producto.id = :productoId AND s.estado = :estado")
	long countByProductoIdAndEstado(@Param("productoId") Long productoId, @Param("estado") EstadoProductoSerie estado);

	@Query("SELECT s FROM ProductoSerie s WHERE s.numeroSerie = :codigo AND s.producto.id = :productoId AND s.estado = :estado")
	Optional<ProductoSerie> findByNumeroSerieAndProductoIdAndEstado(@Param("codigo") String codigo, @Param("productoId") Long productoId, @Param("estado") EstadoProductoSerie estado);

	@Query("SELECT s FROM ProductoSerie s WHERE s.numeroFacturaCompra = :nf")
	List<ProductoSerie> findByNumeroFacturaCompra(@Param("nf") String numeroFactura);

	boolean existsByNumeroSerie(String numeroSerie);
	@Query("SELECT s FROM ProductoSerie s WHERE s.numeroSerie IN :series AND s.producto.id = :productoId")
	List<ProductoSerie> findByNumeroSerieIn(@Param("series") java.util.List<String> series, @Param("productoId") Long productoId);

	@Query("SELECT s FROM ProductoSerie s WHERE s.numeroSerie = :numeroSerie AND s.producto.id = :productoId")
	Optional<ProductoSerie> findByNumeroSerieAndProductoId(@Param("numeroSerie") String numeroSerie, @Param("productoId") Long productoId);

	@Query("SELECT s FROM ProductoSerie s WHERE s.numeroSerie = :numeroSerie")
	Optional<ProductoSerie> findByNumeroSerie(@Param("numeroSerie") String numeroSerie);

	Optional<ProductoSerie> findByNumeroSerieIgnoreCase(String numeroSerie);
	@Modifying
	@Query("DELETE FROM ProductoSerie s WHERE s.producto.id = :productoId")
	void deleteByProductoId(@Param("productoId") Long productoId);
}