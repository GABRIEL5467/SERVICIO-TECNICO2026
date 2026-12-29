package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ClienteHistorial360Dto(
        Long id,
        String tipoIdentificacion,
        String identificacion,
        String nombre,
        String telefono,
        String email,
        String direccion,
        BigDecimal totalGastado,
        int cantidadOrdenes,
        int cantidadFacturas,
        List<OrdenServicioDto> ordenes,
        List<FacturaDto> facturas,
        List<EquipoGarantiaDto> equipos
) {
    public record OrdenServicioDto(Long id, String numeroOrden, String equipo, String falla, String estado, LocalDateTime fecha) {}
    public record FacturaDto(Long id, String numeroFactura, LocalDateTime fecha, BigDecimal total, String estado) {}
    public record EquipoGarantiaDto(String descripcion, String codigo, LocalDateTime fechaEntrega, boolean enGarantia30Dias) {}
}
