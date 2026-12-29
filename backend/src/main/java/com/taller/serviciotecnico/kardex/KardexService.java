package com.taller.serviciotecnico.kardex;

import com.taller.serviciotecnico.model.Repuesto;
import org.springframework.stereotype.Service;

@Service
public class KardexService {

    private final MovimientoKardexRepository repository;

    public KardexService(MovimientoKardexRepository repository) {
        this.repository = repository;
    }

    public void registrarMovimiento(Repuesto producto, String tipoMovimiento, String documentoReferencia,
                                   Integer cantidad, Integer stockAnterior, Integer stockNuevo,
                                   java.math.BigDecimal costoUnitario, String seriesImeis,
                                   String usuarioResponsable, String observacion) {
        MovimientoKardex m = new MovimientoKardex();
        m.setProducto(producto);
        m.setTipoMovimiento(tipoMovimiento);
        m.setDocumentoReferencia(documentoReferencia);
        m.setCantidad(cantidad);
        m.setStockAnterior(stockAnterior);
        m.setStockNuevo(stockNuevo);
        m.setCostoUnitario(costoUnitario);
        m.setSeriesImeis(seriesImeis);
        m.setUsuarioResponsable(usuarioResponsable);
        m.setObservacion(observacion);
        repository.save(m);
    }
}
