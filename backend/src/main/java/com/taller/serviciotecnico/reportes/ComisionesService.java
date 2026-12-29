package com.taller.serviciotecnico.reportes;

import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.model.TipoDetalleProforma;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ComisionesService {
    private final OrdenServicioRepository ordenRepository;
    private final ProformaRepository proformaRepository;

    public ComisionesService(OrdenServicioRepository ordenRepository, ProformaRepository proformaRepository) {
        this.ordenRepository = ordenRepository;
        this.proformaRepository = proformaRepository;
    }

    public static class DetalleOrden {
        public Long numeroOrden;
        public String fechaEntrega;
        public String equipo;
        public String cliente;
        public BigDecimal manoObraUsd;
        public BigDecimal comisionOrdenUsd;
    }

    public static class ComisionTecnico {
        public String tecnico;
        public int cantidadOrdenesCompletadas;
        public BigDecimal totalManoObraGenerada;
        public BigDecimal totalRepuestosInstalados;
        public BigDecimal comisionAPagarUsd;
        public List<DetalleOrden> detalleOrdenes = new ArrayList<>();
    }

    public List<ComisionTecnico> calcular(LocalDate fechaInicio, LocalDate fechaFin, BigDecimal porcentaje) {
        LocalDateTime inicio = fechaInicio.atStartOfDay();
        LocalDateTime fin = fechaFin.atTime(java.time.LocalTime.MAX);
        Map<String, ComisionTecnico> map = new LinkedHashMap<>();

        for (OrdenServicio o : ordenRepository.findAll()) {
            if (o.getEstado() != EstadoOrden.TERMINADA && o.getEstado() != EstadoOrden.ENTREGADA) continue;
            LocalDateTime fecha = o.getFechaActualizacion() != null ? o.getFechaActualizacion() : o.getFechaCreacion();
            if (fecha == null || fecha.isBefore(inicio) || fecha.isAfter(fin)) continue;

            String tecnico = o.getUsuario() != null ? o.getUsuario().getNombre() : "Sin técnico";
            ComisionTecnico ct = map.computeIfAbsent(tecnico, k -> {
                ComisionTecnico c = new ComisionTecnico();
                c.tecnico = k;
                c.totalManoObraGenerada = BigDecimal.ZERO;
                c.totalRepuestosInstalados = BigDecimal.ZERO;
                c.comisionAPagarUsd = BigDecimal.ZERO;
                return c;
            });

            BigDecimal manoObra = BigDecimal.ZERO;
            BigDecimal repuestos = BigDecimal.ZERO;
            for (Proforma p : proformaRepository.findByOrdenId(o.getId())) {
                for (ProformaDetalle d : p.getDetalles()) {
                    double sub = d.getCantidad() * d.getPrecioUnitario();
                    if (d.getTipo() == TipoDetalleProforma.MANO_DE_OBRA) manoObra = manoObra.add(BigDecimal.valueOf(sub));
                    else repuestos = repuestos.add(BigDecimal.valueOf(sub));
                }
            }

            ct.cantidadOrdenesCompletadas++;
            ct.totalManoObraGenerada = ct.totalManoObraGenerada.add(manoObra);
            ct.totalRepuestosInstalados = ct.totalRepuestosInstalados.add(repuestos);

            DetalleOrden det = new DetalleOrden();
            det.numeroOrden = o.getId();
            det.fechaEntrega = (fecha != null ? fecha.toLocalDate().toString() : "");
            det.equipo = (o.getEquipoMarca() != null ? o.getEquipoMarca() : "") + " " + (o.getEquipoModelo() != null ? o.getEquipoModelo() : "");
            det.cliente = o.getCliente();
            det.manoObraUsd = manoObra.setScale(2, RoundingMode.HALF_UP);
            det.comisionOrdenUsd = manoObra.multiply(porcentaje).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            ct.detalleOrdenes.add(det);
        }

        for (ComisionTecnico ct : map.values()) {
            ct.totalManoObraGenerada = ct.totalManoObraGenerada.setScale(2, RoundingMode.HALF_UP);
            ct.totalRepuestosInstalados = ct.totalRepuestosInstalados.setScale(2, RoundingMode.HALF_UP);
            ct.comisionAPagarUsd = ct.totalManoObraGenerada.multiply(porcentaje).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            ct.detalleOrdenes.sort(Comparator.comparing(d -> d.numeroOrden));
        }
        return new ArrayList<>(map.values());
    }
}