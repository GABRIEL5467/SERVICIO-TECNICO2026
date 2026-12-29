package com.taller.serviciotecnico.facturacion;

import com.taller.serviciotecnico.model.Factura;
import org.springframework.stereotype.Component;

@Component
public class InternaMockAutorizadorAdapter implements SriAutorizadorPort {

	@Override
	public ResultadoAutorizacionSri emitirComprobante(Factura factura) {
		String comprobante = factura.getNumeroFacturaFormateado();
		factura.setEstadoFactura("EMITIDA_INTERNA");
		factura.setClaveAccesoSri(null);
		factura.setNumeroAutorizacionSri(null);
		factura.setXmlAutorizadoUrl(null);
		return new ResultadoAutorizacionSri(
				"EMITIDA_INTERNA",
				null,
				null,
				null,
				"Factura " + comprobante + " emitida internamente (mock SRI)."
		);
	}
}
