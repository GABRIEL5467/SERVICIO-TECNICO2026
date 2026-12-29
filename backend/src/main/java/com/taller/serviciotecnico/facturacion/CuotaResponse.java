package com.taller.serviciotecnico.facturacion;

import com.taller.serviciotecnico.model.CuotaCredito;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CuotaResponse(
        Long id,
        Integer numeroCuota,
        LocalDate fechaVencimiento,
        BigDecimal valorCapital,
        BigDecimal valorInteres,
        BigDecimal valorCuotaTotal,
        BigDecimal montoPagado,
        BigDecimal saldoCuota,
        String estadoCuota
) {
    public static CuotaResponse from(CuotaCredito c) {
        return new CuotaResponse(
                c.getId(),
                c.getNumeroCuota(),
                c.getFechaVencimiento(),
                c.getValorCapital(),
                c.getValorInteres(),
                c.getValorCuotaTotal(),
                c.getMontoPagado(),
                c.getSaldoCuota(),
                c.getEstadoCuota());
    }
}
