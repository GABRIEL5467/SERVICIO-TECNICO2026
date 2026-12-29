package com.taller.serviciotecnico.dto;

import java.math.BigDecimal;
import java.util.List;

public record FacturaScanResponse(
    String proveedor,
    String rucProveedor,
    String numeroFactura,
    String numeroAutorizacion,
    String fechaEmision,
    BigDecimal subtotalSinIva,
    BigDecimal totalDescuento,
    BigDecimal totalIva15,
    BigDecimal totalFactura,
    List<ItemFacturaExtraido> items
) {}
