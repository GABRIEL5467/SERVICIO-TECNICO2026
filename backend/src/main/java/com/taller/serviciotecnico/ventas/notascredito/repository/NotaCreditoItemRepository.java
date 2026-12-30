package com.taller.serviciotecnico.ventas.notascredito.repository;

import com.taller.serviciotecnico.ventas.notascredito.model.NotaCreditoItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotaCreditoItemRepository extends JpaRepository<NotaCreditoItem, Long> {
    List<NotaCreditoItem> findByNotaCreditoId(Long notaCreditoId);
}
