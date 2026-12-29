package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.util.List;

public record AuditoriaContableDto(
        boolean ok,
        String mensaje,
        List<String> discrepancias,
        BigDecimal totalFacturado,
        BigDecimal totalIva,
        BigDecimal totalAbonos,
        BigDecimal totalSaldoPendiente
) {}
