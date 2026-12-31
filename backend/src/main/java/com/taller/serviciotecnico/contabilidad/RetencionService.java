package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.repository.CompraFacturaRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.jdbc.core.JdbcTemplate;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class RetencionService {
    private final ComprobanteRetencionRepository retencionRepo;
    private final CuentaContableRepository cuentaRepo;
    private final AsientoContableRepository asientoRepo;
    private final AsientoDetalleRepository asientoDetalleRepo;
    private final FacturaRepository facturaRepository;
    private final CompraFacturaRepository compraFacturaRepository;
    private final PeriodoContableService periodoService;
    private final JdbcTemplate jdbcTemplate;

    public RetencionService(ComprobanteRetencionRepository retencionRepo,
                            CuentaContableRepository cuentaRepo,
                            AsientoContableRepository asientoRepo,
                            AsientoDetalleRepository asientoDetalleRepo,
                            FacturaRepository facturaRepository,
                            CompraFacturaRepository compraFacturaRepository,
                            PeriodoContableService periodoService,
                            JdbcTemplate jdbcTemplate) {
        this.retencionRepo = retencionRepo;
        this.cuentaRepo = cuentaRepo;
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.facturaRepository = facturaRepository;
        this.compraFacturaRepository = compraFacturaRepository;
        this.periodoService = periodoService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @jakarta.annotation.PostConstruct
    public void asegurarColumnasRetencion() {
        try {
            jdbcTemplate.execute("ALTER TABLE comprobante_retencion MODIFY COLUMN porcentaje_renta VARCHAR(60)");
        } catch (Exception ignored) {}
        try {
            jdbcTemplate.execute("ALTER TABLE comprobante_retencion MODIFY COLUMN porcentaje_iva VARCHAR(60)");
        } catch (Exception ignored) {}
    }

    private String usuarioActual() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "Sistema";
    }

    @Transactional
    public ComprobanteRetencion registrarRetencion(Map<String, Object> request) {
        String tipo = (String) request.get("tipo"); // EMITIDA_COMPRA / RECIBIDA_VENTA
        String terceroNombre = (String) request.get("terceroNombre");
        String terceroRuc = (String) request.get("terceroRuc");
        String documentoSustento = (String) request.get("documentoSustento");
        BigDecimal baseRenta = toBigDecimal(request.get("baseImponibleRenta"));
        String pctRenta = (String) request.get("porcentajeRenta");
        BigDecimal valRenta = toBigDecimal(request.get("valorRentaRetenida"));
        BigDecimal baseIva = toBigDecimal(request.get("baseImponibleIva"));
        String pctIva = (String) request.get("porcentajeIva");
        BigDecimal valIva = toBigDecimal(request.get("valorIvaRetenido"));
        BigDecimal total = toBigDecimal(request.get("totalRetenido"));

        if (tipo == null || (!"EMITIDA_COMPRA".equals(tipo) && !"RECIBIDA_VENTA".equals(tipo))) {
            throw new IllegalArgumentException("Tipo de retención inválido: use EMITIDA_COMPRA o RECIBIDA_VENTA.");
        }
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("El total retenido debe ser mayor a cero.");
        }

        String numero = "001-001-" + String.format("%09d", (retencionRepo.count() + 1));
        while (retencionRepo.existsByNumeroRetencion(numero)) {
            numero = "001-001-" + String.format("%09d", (retencionRepo.count() + 2));
        }

        ComprobanteRetencion cr = new ComprobanteRetencion();
        cr.setNumeroRetencion(numero);
        cr.setFechaEmision(LocalDateTime.now());
        cr.setTipo(tipo);
        cr.setTerceroNombre(terceroNombre);
        cr.setTerceroRuc(terceroRuc);
        cr.setDocumentoSustento(documentoSustento);
        cr.setBaseImponibleRenta(baseRenta);
        cr.setPorcentajeRenta(pctRenta);
        cr.setValorRentaRetenida(valRenta);
        cr.setBaseImponibleIva(baseIva);
        cr.setPorcentajeIva(pctIva);
        cr.setValorIvaRetenido(valIva);
        cr.setTotalRetenido(total);
        cr.setEstado("ACTIVO");
        cr.setUsuarioRegistro(usuarioActual());

        // Rebaja saldo del documento de sustento
        if ("EMITIDA_COMPRA".equals(tipo)) {
            CompraFactura cf = null;
            if (documentoSustento != null && !documentoSustento.isBlank()) {
                cf = compraFacturaRepository.findByNumeroFactura(documentoSustento).orElse(null);
            }
            if (cf == null && request.get("compraFacturaId") != null) {
                Long cid = Long.valueOf(request.get("compraFacturaId").toString());
                cf = compraFacturaRepository.findById(cid).orElse(null);
            }
            if (cf == null) {
                throw new IllegalArgumentException("Compra no encontrada: " + documentoSustento);
            }
            BigDecimal saldo = cf.getSaldoPendiente() != null ? cf.getSaldoPendiente() : cf.getTotalFactura();
            if (saldo.compareTo(total) < 0) {
                throw new IllegalArgumentException("El total retenido supera el saldo pendiente de la compra.");
            }
            cf.setSaldoPendiente(saldo.subtract(total));
            compraFacturaRepository.save(cf);
            cr.setCompraFactura(cf);
        } else {
            Factura f = facturaRepository.findByNumeroFacturaCompleto(documentoSustento)
                    .orElseThrow(() -> new IllegalArgumentException("Factura de venta no encontrada: " + documentoSustento));
            BigDecimal saldo = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;
            if (saldo.compareTo(total) < 0) {
                throw new IllegalArgumentException("El total retenido supera el saldo pendiente de la factura.");
            }
            f.setSaldoPendiente(saldo.subtract(total));
            if (f.getSaldoPendiente().compareTo(BigDecimal.ZERO) == 0) {
                f.setEstadoPago("PAGADA");
            } else {
                f.setEstadoPago("PARCIAL");
            }
            facturaRepository.save(f);
            cr.setFacturaVenta(f);
        }

        cr = retencionRepo.save(cr);
        contabilizarRetencion(cr);
        return cr;
    }

    @Transactional
    public void contabilizarRetencion(ComprobanteRetencion cr) {
        if ("EMITIDA_COMPRA".equals(cr.getTipo())) return;
        if (asientoRepo.existsByOrigenTipoAndOrigenId("RETENCION", cr.getId())) return;

        AsientoContable asiento = new AsientoContable(
                "RET-" + cr.getNumeroRetencion(),
                cr.getFechaEmision(),
                "Retención " + cr.getTipo() + " - " + cr.getNumeroRetencion(),
                "RETENCION", cr.getId());

        List<AsientoDetalle> detalles = new ArrayList<>();
        BigDecimal valRenta = cr.getValorRentaRetenida();
        BigDecimal valIva = cr.getValorIvaRetenido();

        if ("EMITIDA_COMPRA".equals(cr.getTipo())) {
            // Gasto por compra (deudor) vs Retenciones por pagar (acreedor)
            CuentaContable cGasto = buscarPorCodigo("6.2.9"); // Otros gastos administrativos
            CuentaContable cRetRenta = buscarPorCodigo("2.1.2.02"); // Retenciones de renta por pagar
            CuentaContable cRetIva = buscarPorCodigo("2.1.2.03"); // Retenciones de IVA por pagar
            if (valRenta.compareTo(BigDecimal.ZERO) > 0) {
                detalles.add(new AsientoDetalle(asiento, cGasto, valRenta, null, "Retención en la fuente renta compra"));
                detalles.add(new AsientoDetalle(asiento, cRetRenta, null, valRenta, "Retención renta por pagar"));
            }
            if (valIva.compareTo(BigDecimal.ZERO) > 0) {
                detalles.add(new AsientoDetalle(asiento, cGasto, valIva, null, "Retención en la fuente IVA compra"));
                detalles.add(new AsientoDetalle(asiento, cRetIva, null, valIva, "Retención IVA por pagar"));
            }
        } else {
            // RECIBIDA_VENTA: Cuenta por cobrar se reduce (acreedor/haber) vs Retenciones recibidas (deudor)
            CuentaContable cCxC = buscarPorCodigo("1.1.2.01"); // Cuentas por cobrar clientes (haber)
            CuentaContable cRetRentaRec = buscarPorCodigo("1.1.3.02"); // Retenciones de renta recibidas (deudor)
            CuentaContable cRetIvaRec = buscarPorCodigo("1.1.3.03"); // Retenciones de IVA recibidas (deudor)
            if (valRenta.compareTo(BigDecimal.ZERO) > 0) {
                detalles.add(new AsientoDetalle(asiento, cRetRentaRec, valRenta, null, "Retención renta recibida cliente"));
                detalles.add(new AsientoDetalle(asiento, cCxC, null, valRenta, "Reducción cuenta por cobrar"));
            }
            if (valIva.compareTo(BigDecimal.ZERO) > 0) {
                detalles.add(new AsientoDetalle(asiento, cRetIvaRec, valIva, null, "Retención IVA recibida cliente"));
                detalles.add(new AsientoDetalle(asiento, cCxC, null, valIva, "Reducción cuenta por cobrar IVA"));
            }
        }

        asiento.setDetalles(detalles);
        periodoService.validarFechaEnPeriodoAbierto(cr.getFechaEmision());
        asientoRepo.save(asiento);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarRetenciones(String buscar, String estado, String tipo,
                                                       LocalDateTime desde, LocalDateTime hasta) {
        List<ComprobanteRetencion> lista = retencionRepo.findAll();
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (ComprobanteRetencion cr : lista) {
            if (estado != null && !estado.isBlank() && !estado.equals(cr.getEstado())) continue;
            if (tipo != null && !tipo.isBlank() && !tipo.equals(cr.getTipo())) continue;
            if (desde != null && (cr.getFechaEmision() == null || cr.getFechaEmision().isBefore(desde))) continue;
            if (hasta != null && (cr.getFechaEmision() == null || cr.getFechaEmision().isAfter(hasta))) continue;
            if (buscar != null && !buscar.isBlank()) {
                String b = buscar.toLowerCase();
                boolean match = (cr.getNumeroRetencion() != null && cr.getNumeroRetencion().toLowerCase().contains(b))
                    || (cr.getTerceroNombre() != null && cr.getTerceroNombre().toLowerCase().contains(b))
                    || (cr.getDocumentoSustento() != null && cr.getDocumentoSustento().toLowerCase().contains(b));
                if (!match) continue;
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", cr.getId());
            m.put("numeroRetencion", cr.getNumeroRetencion());
            m.put("fechaEmision", cr.getFechaEmision() != null ? cr.getFechaEmision().toString() : null);
            m.put("tipo", cr.getTipo());
            m.put("terceroNombre", cr.getTerceroNombre());
            m.put("terceroRuc", cr.getTerceroRuc());
            m.put("documentoSustento", cr.getDocumentoSustento());
            m.put("baseImponibleRenta", cr.getBaseImponibleRenta());
            m.put("porcentajeRenta", cr.getPorcentajeRenta());
            m.put("valorRentaRetenida", cr.getValorRentaRetenida());
            m.put("baseImponibleIva", cr.getBaseImponibleIva());
            m.put("porcentajeIva", cr.getPorcentajeIva());
            m.put("valorIvaRetenido", cr.getValorIvaRetenido());
            m.put("totalRetenido", cr.getTotalRetenido());
            m.put("estado", cr.getEstado());
            m.put("usuarioRegistro", cr.getUsuarioRegistro());
            resultado.add(m);
        }
        resultado.sort((x, y) -> {
            String fx = (String) x.get("fechaEmision");
            String fy = (String) y.get("fechaEmision");
            return fy.compareTo(fx);
        });
        return resultado;
    }

    @Transactional
    public void anularRetencion(Long id) {
        ComprobanteRetencion cr = retencionRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Retención no encontrada: " + id));
        if ("ANULADO".equals(cr.getEstado())) {
            throw new IllegalStateException("La retención ya está anulada.");
        }
        // Revertir saldo del documento de sustento
        if ("EMITIDA_COMPRA".equals(cr.getTipo()) && cr.getCompraFactura() != null) {
            CompraFactura cf = cr.getCompraFactura();
            BigDecimal saldo = cf.getSaldoPendiente() != null ? cf.getSaldoPendiente() : BigDecimal.ZERO;
            cf.setSaldoPendiente(saldo.add(cr.getTotalRetenido()));
            compraFacturaRepository.save(cf);
        } else if ("RECIBIDA_VENTA".equals(cr.getTipo()) && cr.getFacturaVenta() != null) {
            Factura f = cr.getFacturaVenta();
            BigDecimal saldo = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;
            f.setSaldoPendiente(saldo.add(cr.getTotalRetenido()));
            facturaRepository.save(f);
        }
        cr.setEstado("ANULADO");
        retencionRepo.save(cr);
        // Anular asiento contable generado (marcar mediante asiento de reversión no se implementa; se invalida el origen)
        if (asientoRepo.existsByOrigenTipoAndOrigenId("RETENCION", cr.getId())) {
            // No borramos el asiento para mantener trazabilidad; el estado ANULADO lo invalida.
        }
    }

    private BigDecimal toBigDecimal(Object v) {
        if (v == null) return BigDecimal.ZERO;
        if (v instanceof BigDecimal) return (BigDecimal) v;
        return new BigDecimal(v.toString());
    }

    private CuentaContable buscarPorCodigo(String codigo) {
        return cuentaRepo.findByCodigo(codigo).orElse(null);
    }
}
