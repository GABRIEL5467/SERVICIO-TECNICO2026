package com.taller.serviciotecnico.facturacion;

public record ResultadoAutorizacionSri(
		String estadoFactura,
		String claveAccesoSri,
		String numeroAutorizacionSri,
		String xmlAutorizadoUrl,
		String mensaje
) {
}
