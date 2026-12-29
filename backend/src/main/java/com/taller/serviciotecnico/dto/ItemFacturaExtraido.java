package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ItemFacturaExtraido(
    String codigoProveedor,
    String descripcion,
    Integer cantidad,
    BigDecimal precioUnitarioLista,
    BigDecimal descuentoLineaUsd,
    BigDecimal subtotalLineaNeto,
    BigDecimal costoUnitarioNeto,
    String tipoLinea,
    String categoriaMargen,
    boolean esBonificacion,
    List<String> seriesDetectadas,
    BigDecimal precioVentaSinIva,
    BigDecimal precioVentaConIva,
    BigDecimal margenRealPorcentaje,
    BigDecimal utilidadUsd,
    BigDecimal recargoCostoPorcentaje,
    boolean existeEnInventario,
    Long repuestoIdExistente
) {}
