package com.taller.serviciotecnico.facturacion;

import com.taller.serviciotecnico.model.AbonoFactura;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AbonoResponse(
        Long id,
        LocalDateTime fechaAbono,
        BigDecimal montoAbono,
        String formaPagoSri,
        String numeroComprobante,
        String banco,
        String usuarioRegistro,
        String observacion
) {
    public static AbonoResponse from(AbonoFactura a) {
        return new AbonoResponse(
                a.getId(),
                a.getFechaAbono(),
                a.getMontoAbono(),
                a.getFormaPagoSri(),
                a.getNumeroComprobante(),
                a.getBanco(),
                a.getUsuarioRegistro(),
                a.getObservacion());
    }
}
