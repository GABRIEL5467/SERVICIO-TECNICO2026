package com.taller.serviciotecnico.facturacion;

import com.taller.serviciotecnico.model.Factura;

public interface SriAutorizadorPort {

	ResultadoAutorizacionSri emitirComprobante(Factura factura);
}
