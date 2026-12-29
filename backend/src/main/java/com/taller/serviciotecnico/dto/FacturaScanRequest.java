package com.taller.serviciotecnico.dto;

public record FacturaScanRequest(String archivoBase64, String mimeType, Double margenGananciaPorcentaje) {}