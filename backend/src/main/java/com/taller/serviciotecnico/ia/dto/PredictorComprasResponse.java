package com.taller.serviciotecnico.ia.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PredictorComprasResponse(
        String resumenEjecutivoCompras,
        BigDecimal inversionTotalSugeridaUsd,
        List<ProductoUrgenteDto> productosUrgentes,
        List<CapitalDormidoDto> capitalDormido
) {
    public record ProductoUrgenteDto(String codigo, String sku, String descripcion, int stockActual, int salidasUltimos30Dias, int diasEstimadosAgotamiento, int cantidadSugeridaPedido, BigDecimal costoUnitario, BigDecimal inversionEstimadaUsd) {}
    public record CapitalDormidoDto(String codigo, String descripcion, int stockActual, BigDecimal valorInmovilizadoUsd, String sugerenciaAccion) {}
}
