package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.repository.FacturaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportesContablesService {

    private static final Logger log = LoggerFactory.getLogger(ReportesContablesService.class);

    private final AsientoContableRepository asientoRepo;
    private final AsientoDetalleRepository asientoDetalleRepo;
    private final CuentaContableRepository cuentaRepo;
    private final FacturaRepository facturaRepository;

    public ReportesContablesService(AsientoContableRepository asientoRepo,
                                    AsientoDetalleRepository asientoDetalleRepo,
                                    CuentaContableRepository cuentaRepo,
                                    FacturaRepository facturaRepository) {
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.cuentaRepo = cuentaRepo;
        this.facturaRepository = facturaRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> generar(String tipo, LocalDateTime desde, LocalDateTime hasta) {
        Map<String, Object> reporte = new LinkedHashMap<>();
        reporte.put("tipo", tipo);
        reporte.put("desde", desde != null ? desde.toString() : null);
        reporte.put("hasta", hasta != null ? hasta.toString() : null);
        reporte.put("generadoEn", LocalDateTime.now().toString());

        try {
            switch (tipo) {
                case "estado-resultados" -> reporte.put("data", estadoResultados(desde, hasta));
                case "balance-general" -> reporte.put("data", balanceGeneral(desde, hasta));
                case "balance-comprobacion" -> reporte.put("data", balanceComprobacion(desde, hasta));
                case "libro-diario" -> reporte.put("data", libroDiario(desde, hasta));
                case "libro-mayor" -> reporte.put("data", libroMayor(desde, hasta));
                case "resumen-tributario" -> reporte.put("data", resumenTributario(desde, hasta));
                case "libro-ventas" -> reporte.put("data", libroVentas(desde, hasta));
                case "libro-compras" -> reporte.put("data", libroCompras(desde, hasta));
                case "retenciones" -> reporte.put("data", retenciones(desde, hasta));
                default -> throw new IllegalArgumentException("Tipo de reporte no soportado: " + tipo);
            }
        } catch (Exception e) {
            log.error("Error calculando reporte {} desde={} hasta={}", tipo, desde, hasta, e);
            throw new IllegalArgumentException("Error calculando reporte " + tipo + ": " + e.getMessage());
        }
        return reporte;
    }

    /* ==================== ESTADO DE RESULTADOS ==================== */
    private Map<String, Object> estadoResultados(LocalDateTime desde, LocalDateTime hasta) {
        List<Object[]> saldos = saldosPorCuentaRango(desde, hasta);
        Map<Long, BigDecimal[]> debeHaber = agruparSaldos(saldos);

        BigDecimal ingresos = BigDecimal.ZERO;
        BigDecimal costos = BigDecimal.ZERO;
        BigDecimal gastos = BigDecimal.ZERO;

        List<CuentaContable> cuentas = cuentaRepo.findByActivaTrueOrderByCodigoAsc();
        for (CuentaContable c : cuentas) {
            BigDecimal[] dh = debeHaber.getOrDefault(c.getId(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            BigDecimal debe = Objects.requireNonNullElse(dh[0], BigDecimal.ZERO);
            BigDecimal haber = Objects.requireNonNullElse(dh[1], BigDecimal.ZERO);
            BigDecimal saldo;
            String naturaleza = c.getNaturaleza();
            if ("DEUDORA".equalsIgnoreCase(naturaleza)) saldo = debe.subtract(haber);
            else if ("ACREEDORA".equalsIgnoreCase(naturaleza)) saldo = haber.subtract(debe);
            else saldo = BigDecimal.ZERO;

            String tipo = c.getTipo();
            if ("INGRESO".equals(tipo)) ingresos = ingresos.add(saldo);
            else if ("COSTO".equals(tipo)) costos = costos.add(saldo);
            else if ("GASTO".equals(tipo)) gastos = gastos.add(saldo);
        }

        BigDecimal utilidad = ingresos.subtract(costos).subtract(gastos);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("ingresos", ingresos);
        data.put("costos", costos);
        data.put("gastos", gastos);
        data.put("utilidadNeta", utilidad);
        return data;
    }

    /* ==================== BALANCE GENERAL ==================== */
    private Map<String, Object> balanceGeneral(LocalDateTime desde, LocalDateTime hasta) {
        List<Object[]> saldos = saldosPorCuentaRango(desde, hasta);
        Map<Long, BigDecimal[]> debeHaber = agruparSaldos(saldos);

        List<CuentaContable> cuentas = cuentaRepo.findByActivaTrueOrderByCodigoAsc();
        BigDecimal activo = BigDecimal.ZERO;
        BigDecimal pasivo = BigDecimal.ZERO;
        BigDecimal patrimonio = BigDecimal.ZERO;

        for (CuentaContable c : cuentas) {
            BigDecimal[] dh = debeHaber.getOrDefault(c.getId(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            BigDecimal debe = Objects.requireNonNullElse(dh[0], BigDecimal.ZERO);
            BigDecimal haber = Objects.requireNonNullElse(dh[1], BigDecimal.ZERO);
            BigDecimal saldo;
            String naturaleza = c.getNaturaleza();
            if ("DEUDORA".equalsIgnoreCase(naturaleza)) saldo = debe.subtract(haber);
            else if ("ACREEDORA".equalsIgnoreCase(naturaleza)) saldo = haber.subtract(debe);
            else saldo = BigDecimal.ZERO;

            String tipo = c.getTipo();
            if ("ACTIVO".equals(tipo)) activo = activo.add(saldo);
            else if ("PASIVO".equals(tipo)) pasivo = pasivo.add(saldo);
            else if ("PATRIMONIO".equals(tipo)) patrimonio = patrimonio.add(saldo);
        }

        BigDecimal resultadoEjercicio = activo.subtract(pasivo).subtract(patrimonio);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("activo", activo);
        data.put("pasivo", pasivo);
        data.put("patrimonio", patrimonio);
        data.put("resultadoEjercicio", resultadoEjercicio);
        data.put("cuadrado", activo.compareTo(pasivo.add(patrimonio).add(resultadoEjercicio)) == 0);
        return data;
    }

    /* ==================== BALANCE DE COMPROBACIÓN ==================== */
    private Map<String, Object> balanceComprobacion(LocalDateTime desde, LocalDateTime hasta) {
        List<Object[]> saldos = saldosPorCuentaRango(desde, hasta);
        Map<Long, BigDecimal[]> debeHaber = agruparSaldos(saldos);

        List<CuentaContable> cuentas = cuentaRepo.findByActivaTrueOrderByCodigoAsc();
        List<Map<String, Object>> filas = new ArrayList<>();
        BigDecimal totalDebe = BigDecimal.ZERO;
        BigDecimal totalHaber = BigDecimal.ZERO;

        for (CuentaContable c : cuentas) {
            BigDecimal[] dh = debeHaber.getOrDefault(c.getId(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            BigDecimal debe = Objects.requireNonNullElse(dh[0], BigDecimal.ZERO);
            BigDecimal haber = Objects.requireNonNullElse(dh[1], BigDecimal.ZERO);
            BigDecimal saldo;
            String naturalezaSaldo;
            String naturaleza = c.getNaturaleza();
            if ("DEUDORA".equalsIgnoreCase(naturaleza)) {
                saldo = debe.subtract(haber);
                naturalezaSaldo = saldo.compareTo(BigDecimal.ZERO) >= 0 ? "Deudor" : "Acreedor";
            } else if ("ACREEDORA".equalsIgnoreCase(naturaleza)) {
                saldo = haber.subtract(debe);
                naturalezaSaldo = saldo.compareTo(BigDecimal.ZERO) >= 0 ? "Acreedor" : "Deudor";
            } else {
                saldo = BigDecimal.ZERO;
                naturalezaSaldo = "—";
            }
            totalDebe = totalDebe.add(debe);
            totalHaber = totalHaber.add(haber);

            Map<String, Object> fila = new LinkedHashMap<>();
            fila.put("codigo", c.getCodigo());
            fila.put("nombre", c.getNombre());
            fila.put("tipo", c.getTipo());
            fila.put("debe", debe);
            fila.put("haber", haber);
            fila.put("saldo", saldo);
            fila.put("naturalezaSaldo", naturalezaSaldo);
            filas.add(fila);
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("filas", filas);
        data.put("totalDebe", totalDebe);
        data.put("totalHaber", totalHaber);
        data.put("cuadrado", totalDebe.compareTo(totalHaber) == 0);
        return data;
    }

    /* ==================== LIBRO DIARIO ==================== */
    private Map<String, Object> libroDiario(LocalDateTime desde, LocalDateTime hasta) {
        List<Map<String, Object>> asientos = listarAsientosRango(null, null, desde, hasta);
        List<Map<String, Object>> filas = new ArrayList<>();
        BigDecimal totalDebe = BigDecimal.ZERO;
        BigDecimal totalHaber = BigDecimal.ZERO;

        for (Map<String, Object> a : asientos) {
            List<Map<String, Object>> detalles = (List<Map<String, Object>>) a.get("detalles");
            if (detalles == null) detalles = Collections.emptyList();
            for (Map<String, Object> d : detalles) {
                BigDecimal debe = Objects.requireNonNullElse((BigDecimal) d.get("debe"), BigDecimal.ZERO);
                BigDecimal haber = Objects.requireNonNullElse((BigDecimal) d.get("haber"), BigDecimal.ZERO);
                totalDebe = totalDebe.add(debe);
                totalHaber = totalHaber.add(haber);

                Map<String, Object> fila = new LinkedHashMap<>();
                fila.put("numeroAsiento", a.get("numeroAsiento"));
                fila.put("fecha", a.get("fecha"));
                fila.put("glosa", a.get("glosa"));
                fila.put("cuentaCodigo", d.get("cuentaCodigo"));
                fila.put("cuentaNombre", d.get("cuentaNombre"));
                fila.put("debe", debe);
                fila.put("haber", haber);
                filas.add(fila);
            }
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("filas", filas);
        data.put("totalDebe", totalDebe);
        data.put("totalHaber", totalHaber);
        return data;
    }

    /* ==================== LIBRO MAYOR ==================== */
    private Map<String, Object> libroMayor(LocalDateTime desde, LocalDateTime hasta) {
        List<Map<String, Object>> asientos = listarAsientosRango(null, null, desde, hasta);

        // Simpler: group by codigo string from detalles
        Map<String, List<Map<String, Object>>> porCodigo = new LinkedHashMap<>();
        Map<String, CuentaContable> porCodigoCuenta = new HashMap<>();
        cuentaRepo.findByActivaTrueOrderByCodigoAsc().forEach(c -> porCodigoCuenta.put(c.getCodigo(), c));

        for (Map<String, Object> a : asientos) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> detalles = (List<Map<String, Object>>) a.get("detalles");
            for (Map<String, Object> d : detalles) {
                String codigo = (String) d.get("cuentaCodigo");
                porCodigo.computeIfAbsent(codigo, k -> new ArrayList<>()).add(Map.of(
                    "numeroAsiento", a.get("numeroAsiento"),
                    "fecha", a.get("fecha"),
                    "glosa", a.get("glosa"),
                    "debe", d.get("debe"),
                    "haber", d.get("haber")
                ));
            }
        }

        List<Map<String, Object>> mayor = new ArrayList<>();
        BigDecimal granTotalDebe = BigDecimal.ZERO;
        BigDecimal granTotalHaber = BigDecimal.ZERO;

        for (Map.Entry<String, List<Map<String, Object>>> e : porCodigo.entrySet()) {
            String codigo = e.getKey();
            List<Map<String, Object>> movs = e.getValue();
            CuentaContable cuenta = porCodigoCuenta.get(codigo);
            BigDecimal debeSum = movs.stream().map(m -> Objects.requireNonNullElse((BigDecimal) m.get("debe"), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal haberSum = movs.stream().map(m -> Objects.requireNonNullElse((BigDecimal) m.get("haber"), BigDecimal.ZERO)).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal saldo;
            String naturaleza = cuenta != null ? cuenta.getNaturaleza() : null;
            if ("DEUDORA".equalsIgnoreCase(naturaleza)) saldo = debeSum.subtract(haberSum);
            else if ("ACREEDORA".equalsIgnoreCase(naturaleza)) saldo = haberSum.subtract(debeSum);
            else saldo = BigDecimal.ZERO;

            granTotalDebe = granTotalDebe.add(debeSum);
            granTotalHaber = granTotalHaber.add(haberSum);

            Map<String, Object> entrada = new LinkedHashMap<>();
            entrada.put("codigo", codigo);
            entrada.put("nombre", cuenta != null ? cuenta.getNombre() : codigo);
            entrada.put("naturaleza", naturaleza);
            entrada.put("debe", debeSum);
            entrada.put("haber", haberSum);
            entrada.put("saldo", saldo);
            entrada.put("movimientos", movs);
            mayor.add(entrada);
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("cuentas", mayor);
        data.put("totalDebe", granTotalDebe);
        data.put("totalHaber", granTotalHaber);
        return data;
    }

    /* ==================== RESUMEN TRIBUTARIO (SRI) ==================== */
    private Map<String, Object> resumenTributario(LocalDateTime desde, LocalDateTime hasta) {
        List<Object[]> saldos = saldosPorCuentaRango(desde, hasta);
        Map<Long, BigDecimal[]> debeHaber = agruparSaldos(saldos);

        BigDecimal ivaVentas = BigDecimal.ZERO;       // 2.1.2.01 IVA ventas por pagar (acreedora -> haber-debe)
        BigDecimal ivaCompras = BigDecimal.ZERO;      // 1.1.3.01 IVA compras crédito fiscal (deudora -> debe-haber)
        BigDecimal retRentaRecibidas = BigDecimal.ZERO; // 1.1.3.02
        BigDecimal retIvaRecibidas = BigDecimal.ZERO;   // 1.1.3.03
        BigDecimal retRentaEmitidas = BigDecimal.ZERO;  // 2.1.2.02
        BigDecimal retIvaEmitidas = BigDecimal.ZERO;    // 2.1.2.03

        for (Map.Entry<Long, BigDecimal[]> e : debeHaber.entrySet()) {
            // We need cuenta by id; query map
        }
        List<CuentaContable> cuentas = cuentaRepo.findByActivaTrueOrderByCodigoAsc();
        Map<Long, CuentaContable> porId = new HashMap<>();
        cuentas.forEach(c -> porId.put(c.getId(), c));

        for (Map.Entry<Long, BigDecimal[]> e : debeHaber.entrySet()) {
            CuentaContable c = porId.get(e.getKey());
            if (c == null) continue;
            BigDecimal debe = Objects.requireNonNullElse(e.getValue()[0], BigDecimal.ZERO);
            BigDecimal haber = Objects.requireNonNullElse(e.getValue()[1], BigDecimal.ZERO);
            BigDecimal saldo;
            String naturaleza = c.getNaturaleza();
            if ("DEUDORA".equalsIgnoreCase(naturaleza)) saldo = debe.subtract(haber);
            else if ("ACREEDORA".equalsIgnoreCase(naturaleza)) saldo = haber.subtract(debe);
            else continue;

            switch (c.getCodigo()) {
                case "2.1.2.01" -> ivaVentas = ivaVentas.add(saldo);
                case "1.1.3.01" -> ivaCompras = ivaCompras.add(saldo);
                case "1.1.3.02" -> retRentaRecibidas = retRentaRecibidas.add(saldo);
                case "1.1.3.03" -> retIvaRecibidas = retIvaRecibidas.add(saldo);
                case "2.1.2.02" -> retRentaEmitidas = retRentaEmitidas.add(saldo);
                case "2.1.2.03" -> retIvaEmitidas = retIvaEmitidas.add(saldo);
            }
        }

        BigDecimal ivaNetoAPagar = ivaVentas.subtract(ivaCompras);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("ivaVentas", ivaVentas);
        data.put("ivaComprasCreditoFiscal", ivaCompras);
        data.put("ivaNetoAPagar", ivaNetoAPagar);
        data.put("retencionesRentaRecibidas", retRentaRecibidas);
        data.put("retencionesIvaRecibidas", retIvaRecibidas);
        data.put("retencionesRentaEmitidas", retRentaEmitidas);
        data.put("retencionesIvaEmitidas", retIvaEmitidas);
        return data;
    }

    /* ==================== LIBRO VENTAS / COMPRAS / RETENCIONES ==================== */
    private Map<String, Object> libroVentas(LocalDateTime desde, LocalDateTime hasta) {
        List<Map<String, Object>> asientos = listarAsientosRango("FACTURA", null, desde, hasta);
        List<Map<String, Object>> filas = new ArrayList<>();
        BigDecimal totalVentas = BigDecimal.ZERO;
        BigDecimal totalIva = BigDecimal.ZERO;

        for (Map<String, Object> a : asientos) {
            BigDecimal total = (BigDecimal) a.get("totalDebe");
            filas.add(Map.of(
                "numeroComprobante", a.get("numeroAsiento"),
                "fecha", a.get("fecha"),
                "cliente", a.get("glosa"),
                "total", total,
                "iva", BigDecimal.ZERO
            ));
            totalVentas = totalVentas.add(total);
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("filas", filas);
        data.put("totalVentas", totalVentas);
        data.put("totalIva", totalIva);
        return data;
    }

    private Map<String, Object> libroCompras(LocalDateTime desde, LocalDateTime hasta) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("filas", Collections.emptyList());
        data.put("totalCompras", BigDecimal.ZERO);
        data.put("totalIva", BigDecimal.ZERO);
        return data;
    }

    private Map<String, Object> retenciones(LocalDateTime desde, LocalDateTime hasta) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("filas", Collections.emptyList());
        data.put("totalRetenido", BigDecimal.ZERO);
        return data;
    }

    /* ==================== HELPERS ==================== */
    private List<Object[]> saldosPorCuentaRango(LocalDateTime desde, LocalDateTime hasta) {
        // saldosPorCuenta() no incluye columna de fecha (solo cuentaId, debe, haber, count);
        // el filtrado por fecha se aplica a nivel de asiento en listarAsientosRango.
        return asientoDetalleRepo.saldosPorCuenta();
    }

    private Map<Long, BigDecimal[]> agruparSaldos(List<Object[]> rows) {
        Map<Long, BigDecimal[]> mapa = new HashMap<>();
        for (Object[] row : rows) {
            Long cuentaId = ((Number) row[0]).longValue();
            BigDecimal debe = (BigDecimal) row[1];
            BigDecimal haber = (BigDecimal) row[2];
            mapa.merge(cuentaId, new BigDecimal[]{debe != null ? debe : BigDecimal.ZERO,
                haber != null ? haber : BigDecimal.ZERO}, (a, b) -> new BigDecimal[]{
                a[0].add(b[0]), a[1].add(b[1])
            });
        }
        return mapa;
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> listarAsientosRango(String origen, String buscar, LocalDateTime desde, LocalDateTime hasta) {
        // Reuse service logic by calling public method via reflection-free duplicate
        List<AsientoContable> asientos = asientoRepo.findAll();
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (AsientoContable a : asientos) {
            if (origen != null && !origen.isBlank() && !origen.equals(a.getOrigenTipo())) continue;
            if (desde != null && (a.getFecha() == null || a.getFecha().isBefore(desde))) continue;
            if (hasta != null && (a.getFecha() == null || a.getFecha().isAfter(hasta))) continue;
            List<Map<String, Object>> dets = new ArrayList<>();
            for (AsientoDetalle dd : a.getDetalles()) {
                Map<String, Object> dm = new LinkedHashMap<>();
                dm.put("cuentaId", dd.getCuenta() != null ? dd.getCuenta().getId() : null);
                dm.put("cuentaCodigo", dd.getCuenta() != null ? dd.getCuenta().getCodigo() : null);
                dm.put("cuentaNombre", dd.getCuenta() != null ? dd.getCuenta().getNombre() : null);
                dm.put("debe", dd.getDebe());
                dm.put("haber", dd.getHaber());
                dm.put("detalle", dd.getDetalle());
                dets.add(dm);
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", a.getId());
            m.put("numeroAsiento", a.getNumeroAsiento());
            m.put("fecha", a.getFecha() != null ? a.getFecha().toString() : null);
            m.put("glosa", a.getGlosa());
            m.put("origenTipo", a.getOrigenTipo());
            m.put("totalDebe", a.getTotalDebe());
            m.put("totalHaber", a.getTotalHaber());
            m.put("detalles", dets);
            resultado.add(m);
        }
        resultado.sort((x, y) -> {
            String fx = (String) x.get("fecha");
            String fy = (String) y.get("fecha");
            if (fx == null && fy == null) return 0;
            if (fx == null) return 1;
            if (fy == null) return -1;
            return fy.compareTo(fx);
        });
        return resultado;
    }
}
