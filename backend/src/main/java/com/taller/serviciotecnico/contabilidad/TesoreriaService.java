package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.repository.CompraFacturaRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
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
    private final PeriodoContableService periodoService;

    public TesoreriaService(MovimientoTesoreriaRepository movimientoRepo,
                            CuentaContableRepository cuentaRepo,
                            AsientoContableRepository asientoRepo,
                            AsientoDetalleRepository asientoDetalleRepo,
                            FacturaRepository facturaRepository,
                            CompraFacturaRepository compraFacturaRepository,
                            PeriodoContableService periodoService) {
        this.movimientoRepo = movimientoRepo;
        this.cuentaRepo = cuentaRepo;
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.facturaRepository = facturaRepository;
        this.compraFacturaRepository = compraFacturaRepository;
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
            CompraFactura cf = compraFacturaRepository.findByNumeroFactura(documento)
                    .orElseThrow(() -> new IllegalArgumentException("Compra no encontrada: " + documento));
            BigDecimal saldo = cf.getSaldoPendiente() != null ? cf.getSaldoPendiente() : cf.getTotalFactura();
            if (saldo.compareTo(valor) < 0) {
                throw new IllegalArgumentException("El pago supera el saldo pendiente de la compra.");
            }
            cf.setSaldoPendiente(saldo.subtract(valor));
            compraFacturaRepository.save(cf);
            m.setCompraFactura(cf);
        }

        m = movimientoRepo.save(m);
        contabilizarMovimiento(m);
        return m;
    }

    @Transactional
    public void contabilizarMovimiento(MovimientoTesoreria m) {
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
                                                       LocalDateTime desde, LocalDateTime hasta) {
        List<MovimientoTesoreria> lista = movimientoRepo.findAll();
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (MovimientoTesoreria m : lista) {
            if (tipo != null && !tipo.isBlank() && !tipo.equals(m.getTipo())) continue;
            if (estado != null && !estado.isBlank() && !estado.equals(m.getEstado())) continue;
            if (desde != null && (m.getFecha() == null || m.getFecha().isBefore(desde))) continue;
            if (hasta != null && (m.getFecha() == null || m.getFecha().isAfter(hasta))) continue;
            if (buscar != null && !buscar.isBlank()) {
                String b = buscar.toLowerCase();
                boolean match = (m.getNumeroMovimiento() != null && m.getNumeroMovimiento().toLowerCase().contains(b))
                    || (m.getTercero() != null && m.getTercero().toLowerCase().contains(b))
                    || (m.getDocumento() != null && m.getDocumento().toLowerCase().contains(b))
                    || (m.getReferencia() != null && m.getReferencia().toLowerCase().contains(b));
                if (!match) continue;
            }
            Map<String, Object> mm = new LinkedHashMap<>();
            mm.put("id", m.getId());
            mm.put("numeroMovimiento", m.getNumeroMovimiento());
            mm.put("fecha", m.getFecha() != null ? m.getFecha().toString() : null);
            mm.put("tipo", m.getTipo());
            mm.put("medio", m.getMedio());
            mm.put("tercero", m.getTercero());
            mm.put("terceroRuc", m.getTerceroRuc());
            mm.put("documento", m.getDocumento());
            mm.put("referencia", m.getReferencia());
            mm.put("valor", m.getValor());
            mm.put("estado", m.getEstado());
            mm.put("usuarioRegistro", m.getUsuarioRegistro());
            resultado.add(mm);
        }
        resultado.sort((x, y) -> {
            String fx = (String) x.get("fecha");
            String fy = (String) y.get("fecha");
            return fy.compareTo(fx);
        });
        return resultado;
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
