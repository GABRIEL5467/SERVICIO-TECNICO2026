package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.gastos.GastoOperativo;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CompraFacturaRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.gastos.GastoOperativoRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class TesoreriaService {
    private final MovimientoTesoreriaRepository movimientoRepo;
    private final CuentaContableRepository cuentaRepo;
    private final AsientoContableRepository asientoRepo;
    private final AsientoDetalleRepository asientoDetalleRepo;
    private final FacturaRepository facturaRepository;
    private final CompraFacturaRepository compraFacturaRepository;
    private final AbonoFacturaRepository abonoFacturaRepository;
    private final GastoOperativoRepository gastoOperativoRepository;
    private final PeriodoContableService periodoService;

    public TesoreriaService(MovimientoTesoreriaRepository movimientoRepo,
                            CuentaContableRepository cuentaRepo,
                            AsientoContableRepository asientoRepo,
                            AsientoDetalleRepository asientoDetalleRepo,
                            FacturaRepository facturaRepository,
                            CompraFacturaRepository compraFacturaRepository,
                            AbonoFacturaRepository abonoFacturaRepository,
                            GastoOperativoRepository gastoOperativoRepository,
                            PeriodoContableService periodoService) {
        this.movimientoRepo = movimientoRepo;
        this.cuentaRepo = cuentaRepo;
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.facturaRepository = facturaRepository;
        this.compraFacturaRepository = compraFacturaRepository;
        this.abonoFacturaRepository = abonoFacturaRepository;
        this.gastoOperativoRepository = gastoOperativoRepository;
        this.periodoService = periodoService;
    }

    private String usuarioActual() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "Sistema";
    }

    @Transactional
    public MovimientoTesoreria registrarMovimiento(Map<String, Object> request) {
        String tipo = (String) request.get("tipo"); // COBRO / PAGO
        String medio = (String) request.get("medio"); // Transferencia / Cheque / Efectivo
        String tercero = (String) request.get("tercero");
        String terceroRuc = (String) request.get("terceroRuc");
        String documento = (String) request.get("documento");
        String referencia = (String) request.get("referencia");
        BigDecimal valor = toBigDecimal(request.get("valor"));

        if (tipo == null || (!"COBRO".equals(tipo) && !"PAGO".equals(tipo))) {
            throw new IllegalArgumentException("Tipo inválido: use COBRO o PAGO.");
        }
        if (medio == null) throw new IllegalArgumentException("Medio de pago obligatorio.");
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("El valor debe ser mayor a cero.");
        }

        String numero = "MOV-" + String.format("%09d", (movimientoRepo.count() + 1));
        while (movimientoRepo.existsByNumeroMovimiento(numero)) {
            numero = "MOV-" + String.format("%09d", (movimientoRepo.count() + 2));
        }

        MovimientoTesoreria m = new MovimientoTesoreria();
        m.setNumeroMovimiento(numero);
        m.setFecha(LocalDateTime.now());
        m.setTipo(tipo);
        m.setMedio(medio);
        m.setTercero(tercero);
        m.setTerceroRuc(terceroRuc);
        m.setDocumento(documento);
        m.setReferencia(referencia);
        m.setValor(valor);
        m.setEstado("ACTIVO");
        m.setUsuarioRegistro(usuarioActual());

        if ("COBRO".equals(tipo)) {
            Factura f = facturaRepository.findByNumeroFacturaCompleto(documento)
                    .orElseThrow(() -> new IllegalArgumentException("Factura de venta no encontrada: " + documento));
            BigDecimal saldo = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;
            if (saldo.compareTo(valor) < 0) {
                throw new IllegalArgumentException("El cobro supera el saldo pendiente de la factura.");
            }
            f.setSaldoPendiente(saldo.subtract(valor));
            if (f.getSaldoPendiente().compareTo(BigDecimal.ZERO) == 0) {
                f.setEstadoPago("PAGADA");
            } else {
                f.setEstadoPago("PARCIAL");
            }
            facturaRepository.save(f);
            m.setFacturaVenta(f);
        } else {
            if (documento != null && !documento.isBlank()) {
                CompraFactura cf = compraFacturaRepository.findByNumeroFactura(documento).orElse(null);
                if (cf != null) {
                    BigDecimal saldo = cf.getSaldoPendiente() != null ? cf.getSaldoPendiente() : cf.getTotalFactura();
                    if (saldo.compareTo(valor) < 0) {
                        throw new IllegalArgumentException("El pago supera el saldo pendiente de la compra.");
                    }
                    cf.setSaldoPendiente(saldo.subtract(valor));
                    compraFacturaRepository.save(cf);
                    m.setCompraFactura(cf);
                }
            }
        }

        m = movimientoRepo.save(m);
        contabilizarMovimiento(m);
        return m;
    }

    @Transactional
    public void contabilizarMovimiento(MovimientoTesoreria m) {
        if (m.getCompraFactura() != null) return;
        if (asientoRepo.existsByOrigenTipoAndOrigenId("TESORERIA", m.getId())) return;

        AsientoContable asiento = new AsientoContable(
                "MOV-" + m.getNumeroMovimiento(),
                m.getFecha(),
                "Tesorería " + m.getTipo() + " - " + m.getNumeroMovimiento(),
                "TESORERIA", m.getId());

        List<AsientoDetalle> detalles = new ArrayList<>();
        BigDecimal valor = m.getValor();
        CuentaContable cCajaBanco = buscarPorCodigo("1.1.1.01"); // Caja
        if (cCajaBanco == null) cCajaBanco = cuentaRepo.findAll().stream().findFirst().orElse(null);

        if ("COBRO".equals(m.getTipo())) {
            // Caja/Banco (deudor) vs Cuenta por cobrar (acreedor) + Ingreso (acreedor)
            CuentaContable cCxC = buscarPorCodigo("1.1.2.01");
            CuentaContable cVenta = buscarPorCodigo("4.1.1.01");
            detalles.add(new AsientoDetalle(asiento, cCajaBanco, valor, null, "Cobro " + m.getMedio()));
            if (cCxC != null) detalles.add(new AsientoDetalle(asiento, cCxC, null, valor, "Cobro cliente"));
            if (cVenta != null) detalles.add(new AsientoDetalle(asiento, cVenta, null, valor, "Ingreso por cobro"));
        } else {
            // Gasto (deudor) vs Caja/Banco (acreedor)
            CuentaContable cGasto = buscarPorCodigo("6.2.9");
            detalles.add(new AsientoDetalle(asiento, cGasto, valor, null, "Pago a proveedor " + m.getMedio()));
            if (cCajaBanco != null) detalles.add(new AsientoDetalle(asiento, cCajaBanco, null, valor, "Pago " + m.getMedio()));
        }

        asiento.setDetalles(detalles);
        periodoService.validarFechaEnPeriodoAbierto(m.getFecha());
        asientoRepo.save(asiento);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarMovimientos(String buscar, String tipo, String estado,
                                                       LocalDateTime desde, LocalDateTime hasta,
                                                       String medio) {
        List<Map<String, Object>> resultado = new ArrayList<>();

        for (MovimientoTesoreria m : movimientoRepo.findAll()) {
            if (esCobroDuplicadoFacturaContado(m)) continue;
            resultado.add(movimientoManual(m));
        }

        for (Factura f : facturaRepository.findAll()) {
            if (f.getTotalFactura() == null || f.getTotalFactura().compareTo(BigDecimal.ZERO) <= 0) continue;
            if (f.getCondicionPago() != null && !"CONTADO".equalsIgnoreCase(f.getCondicionPago())) continue;
            if (f.getEstadoFactura() != null && f.getEstadoFactura().toUpperCase(Locale.ROOT).contains("ANUL")) continue;
            resultado.add(movimientoFacturaContado(f));
        }

        for (AbonoFactura a : abonoFacturaRepository.findAll()) {
            Factura f = a.getFactura();
            if (f != null && f.getEstadoFactura() != null && f.getEstadoFactura().toUpperCase(Locale.ROOT).contains("ANUL")) continue;
            resultado.add(movimientoAbono(a));
        }

        for (GastoOperativo g : gastoOperativoRepository.findAll()) {
            if (g.getMonto() == null || g.getMonto().compareTo(BigDecimal.ZERO) <= 0) continue;
            resultado.add(movimientoGasto(g));
        }

        String busqueda = buscar == null ? "" : buscar.trim().toLowerCase(Locale.ROOT);
        String tipoFiltro = tipo == null ? "" : tipo.trim().toUpperCase(Locale.ROOT);
        String estadoFiltro = estado == null ? "" : estado.trim().toUpperCase(Locale.ROOT);
        String medioFiltro = medio == null ? "" : normalizarMedio(medio);

        List<Map<String, Object>> filtrados = new ArrayList<>();
        for (Map<String, Object> mm : resultado) {
            if (!tipoFiltro.isEmpty() && !tipoFiltro.equals(mm.get("tipo"))) continue;
            if (!estadoFiltro.isEmpty() && !estadoFiltro.equals(mm.get("estado"))) continue;
            if (!medioFiltro.isEmpty() && !medioFiltro.equals(mm.get("medio"))) continue;

            LocalDateTime fecha = mm.get("fecha") == null
                    ? null
                    : LocalDateTime.parse((String) mm.get("fecha"));
            if (desde != null && (fecha == null || fecha.isBefore(desde))) continue;
            if (hasta != null && (fecha == null || fecha.isAfter(hasta))) continue;

            if (!busqueda.isEmpty()) {
                String texto = String.join(" ",
                        String.valueOf(mm.get("numeroMovimiento")),
                        String.valueOf(mm.get("tercero")),
                        String.valueOf(mm.get("documento")),
                        String.valueOf(mm.get("referencia")),
                        String.valueOf(mm.get("medio")),
                        String.valueOf(mm.get("origen")));
                if (!texto.toLowerCase(Locale.ROOT).contains(busqueda)) continue;
            }

            filtrados.add(mm);
        }

        filtrados.sort((x, y) -> {
            String fx = String.valueOf(x.get("fecha"));
            String fy = String.valueOf(y.get("fecha"));
            int comparacion = fy.compareTo(fx);
            if (comparacion != 0) return comparacion;
            return Long.compare((Long) y.get("id"), (Long) x.get("id"));
        });

        return filtrados;
    }

    private boolean esCobroDuplicadoFacturaContado(MovimientoTesoreria m) {
        return "COBRO".equalsIgnoreCase(m.getTipo())
                && m.getFacturaVenta() != null
                && m.getFacturaVenta().getCondicionPago() != null
                && "CONTADO".equalsIgnoreCase(m.getFacturaVenta().getCondicionPago());
    }

    private Map<String, Object> movimientoManual(MovimientoTesoreria m) {
        String tercero = m.getTercero();
        String documento = m.getDocumento();
        String origen = "TESORERIA";

        if ("PAGO".equalsIgnoreCase(m.getTipo()) && m.getCompraFactura() != null) {
            origen = "COMPRA_PAGO";
            if (tercero == null || tercero.isBlank()) tercero = m.getCompraFactura().getProveedor();
            if (documento == null || documento.isBlank()) documento = m.getCompraFactura().getNumeroFactura();
        }

        return baseMovimiento(
                m.getId(),
                m.getNumeroMovimiento(),
                m.getFecha(),
                m.getTipo(),
                m.getMedio(),
                tercero,
                m.getTerceroRuc(),
                documento,
                m.getReferencia(),
                m.getValor(),
                m.getEstado(),
                m.getUsuarioRegistro(),
                origen,
                m.getId()
        );
    }

    private Map<String, Object> movimientoFacturaContado(Factura f) {
        String tercero = f.getCliente() != null ? f.getCliente().getNombre() : null;
        String identificacion = f.getCliente() != null ? f.getCliente().getNumeroIdentificacion() : null;

        return baseMovimiento(
                f.getId(),
                "FAC-" + f.getId(),
                f.getFechaEmision(),
                "COBRO",
                medioFactura(f),
                tercero,
                identificacion,
                f.getNumeroFacturaCompleto(),
                "Factura al contado",
                f.getTotalFactura(),
                "ACTIVO",
                f.getUsuarioEmisor(),
                "FACTURA_CONTADO",
                f.getId()
        );
    }

    private Map<String, Object> movimientoAbono(AbonoFactura a) {
        Factura f = a.getFactura();
        String tercero = f != null && f.getCliente() != null ? f.getCliente().getNombre() : null;
        String identificacion = f != null && f.getCliente() != null ? f.getCliente().getNumeroIdentificacion() : null;
        String documento = f != null ? f.getNumeroFacturaCompleto() : a.getNumeroComprobante();
        String referencia = a.getNumeroComprobante();
        if (referencia == null || referencia.isBlank()) referencia = "Abono de factura";
        if (a.getObservacion() != null && !a.getObservacion().isBlank()) {
            referencia = referencia + " - " + a.getObservacion();
        }

        return baseMovimiento(
                a.getId(),
                "ABN-" + a.getId(),
                a.getFechaAbono(),
                "COBRO",
                medioAbono(a),
                tercero,
                identificacion,
                documento,
                referencia,
                a.getMontoAbono(),
                "ACTIVO",
                a.getUsuarioRegistro(),
                "ABONO",
                a.getId()
        );
    }

    private Map<String, Object> movimientoGasto(GastoOperativo g) {
        String tercero = g.getDescripcion();
        if (tercero == null || tercero.isBlank()) tercero = g.getCategoria();

        return baseMovimiento(
                g.getId(),
                "GAS-" + g.getId(),
                g.getFecha(),
                "PAGO",
                g.getMetodoPago(),
                tercero,
                null,
                g.getNumeroComprobante(),
                g.getCategoria(),
                g.getMonto(),
                "ACTIVO",
                g.getUsuarioRegistro(),
                "GASTO",
                g.getId()
        );
    }

    private Map<String, Object> baseMovimiento(
            Long id,
            String numeroMovimiento,
            LocalDateTime fecha,
            String tipo,
            String medio,
            String tercero,
            String terceroRuc,
            String documento,
            String referencia,
            BigDecimal valor,
            String estado,
            String usuarioRegistro,
            String origen,
            Long origenId) {
        Map<String, Object> mm = new LinkedHashMap<>();
        mm.put("id", id);
        mm.put("numeroMovimiento", numeroMovimiento);
        mm.put("fecha", fecha != null ? fecha.toString() : null);
        mm.put("tipo", tipo);
        mm.put("medio", normalizarMedio(medio));
        mm.put("tercero", tercero);
        mm.put("terceroRuc", terceroRuc);
        mm.put("documento", documento);
        mm.put("referencia", referencia);
        mm.put("valor", valor != null ? valor : BigDecimal.ZERO);
        mm.put("estado", estado != null ? estado : "ACTIVO");
        mm.put("usuarioRegistro", usuarioRegistro);
        mm.put("origen", origen);
        mm.put("origenId", origenId);
        return mm;
    }

    private String medioFactura(Factura f) {
        if (tieneValor(f.getNumeroComprobanteTransferencia()) || tieneValor(f.getBancoOrigenTransferencia())) {
            return "Transferencia";
        }
        return medioFormaPago(f.getFormaPagoSri());
    }

    private String medioAbono(AbonoFactura a) {
        if (tieneValor(a.getBanco())) return "Transferencia";
        return medioFormaPago(a.getFormaPagoSri());
    }

    private String medioFormaPago(String formaPagoSri) {
        if (formaPagoSri == null || formaPagoSri.isBlank()) return "Efectivo";
        String fp = formaPagoSri.trim();
        if ("01".equals(fp)) return "Efectivo";
        if ("02".equals(fp) || "16".equals(fp) || "19".equals(fp)) return "Tarjeta";
        if ("06".equals(fp) || "20".equals(fp)) return "Transferencia";
        return normalizarMedio(fp);
    }

    private boolean tieneValor(String valor) {
        return valor != null && !valor.isBlank();
    }

    private String normalizarMedio(String medio) {
        if (medio == null || medio.isBlank()) return "Efectivo";
        String m = medio.trim().toLowerCase(Locale.ROOT);
        if (m.contains("efectivo") || m.contains("cash")) return "Efectivo";
        if (m.contains("tarjeta") || m.contains("credito") || m.contains("debito")) return "Tarjeta";
        if (m.contains("transferencia") || m.contains("banco") || m.contains("cheque") || m.contains("otro")) {
            return "Transferencia";
        }
        return medio.trim();
    }

    @Transactional
    public void anularMovimiento(Long id) {
        MovimientoTesoreria m = movimientoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Movimiento no encontrado: " + id));
        if ("ANULADO".equals(m.getEstado())) {
            throw new IllegalStateException("El movimiento ya está anulado.");
        }

        // Revertir saldo del documento
        if ("COBRO".equals(m.getTipo()) && m.getFacturaVenta() != null) {
            Factura f = m.getFacturaVenta();
            BigDecimal saldo = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;
            f.setSaldoPendiente(saldo.add(m.getValor()));
            f.setEstadoPago("PARCIAL");
            facturaRepository.save(f);
        } else if ("PAGO".equals(m.getTipo()) && m.getCompraFactura() != null) {
            CompraFactura cf = m.getCompraFactura();
            BigDecimal saldo = cf.getSaldoPendiente() != null ? cf.getSaldoPendiente() : BigDecimal.ZERO;
            cf.setSaldoPendiente(saldo.add(m.getValor()));
            compraFacturaRepository.save(cf);
        }

        m.setEstado("ANULADO");
        movimientoRepo.save(m);

        // Asiento de reversión contable
        AsientoContable reverso = new AsientoContable(
                "REV-" + m.getNumeroMovimiento(),
                LocalDateTime.now(),
                "Reversión anulación tesorería " + m.getNumeroMovimiento(),
                "TESORERIA_ANULACION", m.getId());

        List<AsientoDetalle> detalles = new ArrayList<>();
        BigDecimal valor = m.getValor();
        CuentaContable cCajaBanco = buscarPorCodigo("1.1.1.01");
        if (cCajaBanco == null) cCajaBanco = cuentaRepo.findAll().stream().findFirst().orElse(null);

        if ("COBRO".equals(m.getTipo())) {
            // Invertir: Caja (haber) vs CxC (deudor)
            CuentaContable cCxC = buscarPorCodigo("1.1.2.01");
            if (cCxC != null) detalles.add(new AsientoDetalle(reverso, cCxC, valor, null, "Reversión cobro"));
            if (cCajaBanco != null) detalles.add(new AsientoDetalle(reverso, cCajaBanco, null, valor, "Reversión cobro"));
        } else {
            CuentaContable cGasto = buscarPorCodigo("6.2.9");
            if (cGasto != null) detalles.add(new AsientoDetalle(reverso, cGasto, null, valor, "Reversión pago"));
            if (cCajaBanco != null) detalles.add(new AsientoDetalle(reverso, cCajaBanco, valor, null, "Reversión pago"));
        }
        reverso.setDetalles(detalles);
        periodoService.validarFechaEnPeriodoAbierto(LocalDateTime.now());
        asientoRepo.save(reverso);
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
