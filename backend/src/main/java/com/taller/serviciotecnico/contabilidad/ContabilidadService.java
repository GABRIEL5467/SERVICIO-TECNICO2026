package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.dto.ItemFacturaExtraido;
import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.nomina.RolPago;
import com.taller.serviciotecnico.repository.FacturaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ContabilidadService {
    private final CuentaContableRepository cuentaRepo;
    private final AsientoContableRepository asientoRepo;
    private final AsientoDetalleRepository asientoDetalleRepo;
    private final FacturaRepository facturaRepository;
    private final PeriodoContableService periodoService;

    public ContabilidadService(CuentaContableRepository cuentaRepo,
                               AsientoContableRepository asientoRepo,
                               AsientoDetalleRepository asientoDetalleRepo,
                               FacturaRepository facturaRepository,
                               PeriodoContableService periodoService) {
        this.cuentaRepo = cuentaRepo;
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.facturaRepository = facturaRepository;
        this.periodoService = periodoService;
    }

    // ---------- Inicializador NIIF Ecuador (67 cuentas) ----------

    @jakarta.annotation.PostConstruct
    @Transactional
    public void inicializarPlanCuentas() {
        if (cuentaRepo.count() > 0) return;

        List<CuentaContable> cuentas = new ArrayList<>();

        // 1 ACTIVO
        cuentas.add(c("1", "ACTIVO", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1", "Activo corriente", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1.1", "Efectivo y equivalentes", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1.1.01", "Caja", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.1.02", "Bancos", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.2", "Cuentas por cobrar", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1.2.01", "Cuentas por cobrar clientes", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.2.02", "(-) Provisión para cuentas incobrables", "ACTIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("1.1.3", "Activos por impuestos corrientes", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1.3.01", "IVA compras (crédito fiscal)", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.3.02", "Retenciones de renta recibidas", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.3.03", "Retenciones de IVA recibidas", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.1.4", "Inventarios", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.1.4.01", "Inventario de mercaderías", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.2", "Activo no corriente", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.2.1", "Propiedad, planta y equipo", "ACTIVO", null, true, true, true));
        cuentas.add(c("1.2.1.01", "Maquinaria y equipo", "ACTIVO", "DEUDORA", false, true, true));
        cuentas.add(c("1.2.1.02", "(-) Depreciación acumulada", "ACTIVO", "ACREEDORA", false, true, true));

        // 2 PASIVO
        cuentas.add(c("2", "PASIVO", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1", "Pasivo corriente", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1.1", "Cuentas por pagar", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1.1.01", "Cuentas por pagar proveedores", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.2", "Obligaciones tributarias", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1.2.01", "IVA ventas por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.2.02", "Retenciones de renta por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.2.03", "Retenciones de IVA por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.2.04", "Impuesto a la renta por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.3", "Obligaciones laborales", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1.3.01", "Sueldos por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.3.02", "IESS por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.3.03", "Beneficios sociales por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.3.04", "Contribuciones IECE y SECAP por pagar", "PASIVO", "ACREEDORA", false, true, true));
        cuentas.add(c("2.1.4", "Otras obligaciones", "PASIVO", null, true, true, true));
        cuentas.add(c("2.1.4.01", "Otras cuentas por pagar", "PASIVO", "ACREEDORA", false, true, true));

        // 3 PATRIMONIO
        cuentas.add(c("3", "PATRIMONIO", "PATRIMONIO", null, true, true, true));
        cuentas.add(c("3.1", "Capital", "PATRIMONIO", null, true, true, true));
        cuentas.add(c("3.1.1", "Capital social", "PATRIMONIO", "ACREEDORA", false, true, true));
        cuentas.add(c("3.2", "Resultados", "PATRIMONIO", null, true, true, true));
        cuentas.add(c("3.2.1", "Resultados acumulados", "PATRIMONIO", "ACREEDORA", false, true, true));
        cuentas.add(c("3.2.2", "Resultado del ejercicio", "PATRIMONIO", "ACREEDORA", false, true, true));

        // 4 INGRESOS
        cuentas.add(c("4", "INGRESOS", "INGRESO", null, true, true, true));
        cuentas.add(c("4.1", "Ingresos por ventas y servicios", "INGRESO", null, true, true, true));
        cuentas.add(c("4.1.1", "Ventas", "INGRESO", null, true, true, true));
        cuentas.add(c("4.1.1.01", "Ventas de bienes", "INGRESO", "ACREEDORA", false, true, true));
        cuentas.add(c("4.1.1.02", "Prestación de servicios", "INGRESO", "ACREEDORA", false, true, true));
        cuentas.add(c("4.1.2", "(-) Devoluciones y descuentos", "INGRESO", null, true, true, true));
        cuentas.add(c("4.1.2.01", "(-) Devoluciones y descuentos en ventas", "INGRESO", "DEUDORA", false, true, true));
        cuentas.add(c("4.2", "Otros ingresos", "INGRESO", null, true, true, true));
        cuentas.add(c("4.2.1", "Otros ingresos operacionales", "INGRESO", "ACREEDORA", false, true, true));

        // 5 COSTOS
        cuentas.add(c("5", "COSTOS", "COSTO", null, true, true, true));
        cuentas.add(c("5.1", "Costo de ventas", "COSTO", null, true, true, true));
        cuentas.add(c("5.1.1", "Costo de ventas de bienes", "COSTO", null, true, true, true));
        cuentas.add(c("5.1.1.01", "Costo de ventas de bienes", "COSTO", "DEUDORA", false, true, true));

        // 6 GASTOS
        cuentas.add(c("6", "GASTOS", "GASTO", null, true, true, true));
        cuentas.add(c("6.1", "Gastos de venta", "GASTO", null, true, true, true));
        cuentas.add(c("6.1.1", "Publicidad y promoción", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.1.2", "Comisiones", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.1.3", "Gastos de venta diversos", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2", "Gastos administrativos", "GASTO", null, true, true, true));
        cuentas.add(c("6.2.1", "Sueldos y salarios", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.2", "Aportes patronales IESS", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.3", "Beneficios sociales", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.4", "Honorarios profesionales", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.5", "Arrendamientos", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.6", "Servicios básicos", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.7", "Suministros y materiales", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.8", "Depreciación de propiedades, planta y equipo", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.9", "Otros gastos administrativos", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.2.10", "Contribuciones IECE y SECAP", "GASTO", "DEUDORA", false, true, true));
        cuentas.add(c("6.3", "Gastos financieros", "GASTO", null, true, true, true));
        cuentas.add(c("6.3.1", "Intereses y comisiones bancarias", "GASTO", "DEUDORA", false, true, true));

        for (CuentaContable cta : cuentas) {
            cuentaRepo.save(cta);
        }
    }

    private CuentaContable c(String codigo, String nombre, String tipo, String naturaleza, Boolean esGrupo, Boolean esBase, Boolean activa) {
        return new CuentaContable(codigo, nombre, tipo, naturaleza, esGrupo, esBase, activa);
    }

    // ---------- CRUD plan de cuentas ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarPlanCuentas(String buscar, String tipo) {
        List<CuentaContable> cuentas = cuentaRepo.findByActivaTrueOrderByCodigoAsc();
        List<Map<String, Object>> resultado = new ArrayList<>();

        // precargar saldos por cuenta desde asientos
        List<Object[]> saldos = asientoDetalleRepo.saldosPorCuenta();
        Map<Long, BigDecimal> debePorCuenta = new HashMap<>();
        Map<Long, BigDecimal> haberPorCuenta = new HashMap<>();
        Map<Long, Long> movCount = new HashMap<>();
        for (Object[] row : saldos) {
            Long cuentaId = ((Number) row[0]).longValue();
            BigDecimal debe = (BigDecimal) row[1];
            BigDecimal haber = (BigDecimal) row[2];
            Long mov = ((Number) row[3]).longValue();
            debePorCuenta.put(cuentaId, debe != null ? debe : BigDecimal.ZERO);
            haberPorCuenta.put(cuentaId, haber != null ? haber : BigDecimal.ZERO);
            movCount.put(cuentaId, mov);
        }

        for (CuentaContable c : cuentas) {
            if (buscar != null && !buscar.isBlank()) {
                String b = buscar.toLowerCase();
                if (!(c.getCodigo().toLowerCase().contains(b) || (c.getNombre() != null && c.getNombre().toLowerCase().contains(b)))) continue;
            }
            if (tipo != null && !tipo.isBlank() && !"TODOS".equalsIgnoreCase(tipo)) {
                if (!tipo.equalsIgnoreCase(c.getTipo())) continue;
            }
            BigDecimal debe = debePorCuenta.getOrDefault(c.getId(), BigDecimal.ZERO);
            BigDecimal haber = haberPorCuenta.getOrDefault(c.getId(), BigDecimal.ZERO);
            BigDecimal saldo;
            String naturaleza = c.getNaturaleza();
            if ("DEUDORA".equals(naturaleza)) {
                saldo = debe.subtract(haber);
            } else if ("ACREEDORA".equals(naturaleza)) {
                saldo = haber.subtract(debe);
            } else {
                saldo = BigDecimal.ZERO;
            }
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getId());
            m.put("codigo", c.getCodigo());
            m.put("nombre", c.getNombre());
            m.put("tipo", c.getTipo());
            m.put("naturaleza", c.getNaturaleza());
            m.put("esGrupo", c.getEsGrupo());
            m.put("esBase", c.getEsBase());
            m.put("activa", c.getActiva());
            m.put("saldo", saldo);
            m.put("movimientosCount", movCount.getOrDefault(c.getId(), 0L));
            m.put("nivel", nivel(c.getCodigo()));
            resultado.add(m);
        }
        return resultado;
    }

    private int nivel(String codigo) {
        if (codigo == null) return 0;
        return codigo.split("\\.").length;
    }

    @Transactional
    public CuentaContable crearCuenta(CuentaContable nueva) {
        if (nueva.getCodigo() == null || nueva.getCodigo().isBlank()) {
            throw new IllegalArgumentException("El código es obligatorio");
        }
        if (cuentaRepo.existsByCodigo(nueva.getCodigo())) {
            throw new IllegalArgumentException("Ya existe una cuenta con el código " + nueva.getCodigo());
        }
        nueva.setEsBase(false);
        nueva.setActiva(nueva.getActiva() != null && nueva.getActiva());
        return cuentaRepo.save(nueva);
    }

    // ---------- Contabilización automática ----------

    @Transactional
    public void contabilizarFactura(Long facturaId) {
        Factura f = facturaRepository.findById(facturaId)
                .orElseThrow(() -> new IllegalArgumentException("Factura no encontrada: " + facturaId));
        if (asientoRepo.existsByOrigenTipoAndOrigenId("FACTURA", facturaId)) return;

        periodoService.validarFechaEnPeriodoAbierto(f.getFechaEmision() != null ? f.getFechaEmision() : LocalDateTime.now());

        AsientoContable asiento = new AsientoContable("AS-" + facturaId, f.getFechaEmision(),
                "Factura de venta " + f.getNumeroFacturaCompleto(), "FACTURA", facturaId);

        BigDecimal total = f.getTotalFactura() != null ? f.getTotalFactura() : BigDecimal.ZERO;
        BigDecimal iva15 = f.getValorIva15() != null ? f.getValorIva15() : BigDecimal.ZERO;
        BigDecimal subtotal = f.getSubtotal15() != null ? f.getSubtotal15() : BigDecimal.ZERO;

        CuentaContable cVentas = buscarPorCodigo("4.1.1.01");
        CuentaContable cIVAVentas = buscarPorCodigo("2.1.2.01");
        CuentaContable cCxC = buscarPorCodigo("1.1.2.01");
        CuentaContable cCosto = buscarPorCodigo("5.1.1.01");
        CuentaContable cInventario = buscarPorCodigo("1.1.4.01");

        List<AsientoDetalle> detalles = new ArrayList<>();
        if ("CREDITO".equals(f.getCondicionPago())) {
            detalles.add(d(asiento, cCxC, total, null, "Venta a crédito"));
        } else {
            detalles.add(d(asiento, cCajaBanco(), total, null, "Venta de contado"));
        }
        detalles.add(d(asiento, cVentas, null, subtotal, "Ingreso por ventas"));
        if (iva15.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(d(asiento, cIVAVentas, null, iva15, "IVA ventas por pagar"));
        }
        asiento.setDetalles(detalles);
        asientoRepo.save(asiento);
    }

    private CuentaContable cCajaBanco() {
        CuentaContable c = buscarPorCodigo("1.1.1.01");
        return c != null ? c : cuentaRepo.findAll().stream().findFirst().orElse(null);
    }

    private CuentaContable buscarPorCodigo(String codigo) {
        return cuentaRepo.findByCodigo(codigo).orElse(null);
    }

    private AsientoDetalle d(AsientoContable asiento, CuentaContable cuenta, BigDecimal debe, BigDecimal haber, String det) {
        return new AsientoDetalle(asiento, cuenta, debe, haber, det);
    }

    // ---------- Listado Libro Diario (asientos) ----------

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarAsientos(String buscar, String origen, LocalDateTime desde, LocalDateTime hasta) {
        List<AsientoContable> asientos = asientoRepo.findAll();
        List<Map<String, Object>> resultado = new ArrayList<>();

        for (AsientoContable a : asientos) {
            if (origen != null && !origen.isBlank() && !origen.equals(a.getOrigenTipo())) continue;
            if (desde != null && (a.getFecha() == null || a.getFecha().isBefore(desde))) continue;
            if (hasta != null && (a.getFecha() == null || a.getFecha().isAfter(hasta))) continue;
            if (buscar != null && !buscar.isBlank()) {
                String b = buscar.toLowerCase();
                boolean match = (a.getNumeroAsiento() != null && a.getNumeroAsiento().toLowerCase().contains(b))
                    || (a.getGlosa() != null && a.getGlosa().toLowerCase().contains(b))
                    || (a.getOrigenTipo() != null && a.getOrigenTipo().toLowerCase().contains(b));
                if (!match) continue;
            }

            List<Map<String, Object>> dets = new ArrayList<>();
            for (AsientoDetalle dd : a.getDetalles()) {
                Map<String, Object> dm = new LinkedHashMap<>();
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
            m.put("origenId", a.getOrigenId());
            m.put("totalDebe", a.getTotalDebe());
            m.put("totalHaber", a.getTotalHaber());
            m.put("estado", "ACTIVO");
            m.put("detalles", dets);
            resultado.add(m);
        }
        resultado.sort((x, y) -> {
            String fx = (String) x.get("fecha");
            String fy = (String) y.get("fecha");
            return fy.compareTo(fx);
        });
        return resultado;
    }

    public Map<String, Object> obtenerAsiento(Long id) {
        AsientoContable a = asientoRepo.findById(id).orElse(null);
        if (a == null) return null;
        List<Map<String, Object>> dets = new ArrayList<>();
        for (AsientoDetalle dd : a.getDetalles()) {
            Map<String, Object> dm = new LinkedHashMap<>();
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
        m.put("origenId", a.getOrigenId());
        m.put("totalDebe", a.getTotalDebe());
        m.put("totalHaber", a.getTotalHaber());
        m.put("estado", "ACTIVO");
        m.put("detalles", dets);
        return m;
    }

    // ---------- Asiento manual (partida doble estricta) ----------

    @Transactional
    public Map<String, Object> crearAsientoManual(Map<String, Object> request) {
        String glosa = (String) request.get("glosa");
        String origenTipo = (String) request.getOrDefault("origenTipo", "MANUAL");
        Long origenId = request.get("origenId") != null ? Long.valueOf(request.get("origenId").toString()) : null;
        String fechaStr = (String) request.get("fecha");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> detallesReq = (List<Map<String, Object>>) request.get("detalles");

        if (detallesReq == null || detallesReq.isEmpty()) {
            throw new IllegalArgumentException("El asiento debe tener al menos una partida");
        }

        LocalDateTime fecha = fechaStr != null ? LocalDateTime.parse(fechaStr) : LocalDateTime.now();
        periodoService.validarFechaEnPeriodoAbierto(fecha);

        BigDecimal totalDebe = BigDecimal.ZERO;
        BigDecimal totalHaber = BigDecimal.ZERO;
        List<AsientoDetalle> detalles = new ArrayList<>();

        for (Map<String, Object> dr : detallesReq) {
            Long cuentaId = Long.valueOf(dr.get("cuentaId").toString());
            CuentaContable cuenta = cuentaRepo.findById(cuentaId)
                    .orElseThrow(() -> new IllegalArgumentException("Cuenta no encontrada: " + cuentaId));
            BigDecimal debe = new BigDecimal(dr.get("debe") != null ? dr.get("debe").toString() : "0");
            BigDecimal haber = new BigDecimal(dr.get("haber") != null ? dr.get("haber").toString() : "0");
            String det = (String) dr.get("detalle");
            totalDebe = totalDebe.add(debe);
            totalHaber = totalHaber.add(haber);
            detalles.add(new AsientoDetalle(null, cuenta, debe, haber, det));
        }

        if (totalDebe.compareTo(totalHaber) != 0) {
            throw new IllegalArgumentException("Partida doble no cuadrada: Debe=" + totalDebe + " Haber=" + totalHaber);
        }

        String numero = "AS-M-" + System.currentTimeMillis();
        AsientoContable asiento = new AsientoContable(numero, fecha, glosa != null ? glosa : "Asiento manual", origenTipo, origenId);
        asiento.setTotalDebe(totalDebe);
        asiento.setTotalHaber(totalHaber);
        asiento.setDetalles(new ArrayList<>());
        asientoRepo.save(asiento);
        for (AsientoDetalle dd : detalles) {
            dd.setAsiento(asiento);
            asientoDetalleRepo.save(dd);
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", asiento.getId());
        resp.put("numeroAsiento", asiento.getNumeroAsiento());
        resp.put("totalDebe", asiento.getTotalDebe());
        resp.put("totalHaber", asiento.getTotalHaber());
        resp.put("ok", true);
        return resp;
    }

    // ---------- Contabilización automática de nómina (partida doble) ----------

    @Transactional
    public Long contabilizarRolPago(RolPago rol) {
        if (asientoRepo.existsByOrigenTipoAndOrigenId("NOMINA", rol.getId())) {
            return asientoRepo.findByOrigenTipoOrderByFechaDesc("NOMINA").stream()
                    .filter(a -> a.getOrigenId() != null && a.getOrigenId().equals(rol.getId()))
                    .findFirst()
                    .map(AsientoContable::getId)
                    .orElse(null);
        }

        String numero = "NOM-" + rol.getPeriodoMes().replace("-", "") + "-" + String.format("%04d", rol.getEmpleadoId());
        java.time.LocalDateTime fecha = java.time.LocalDateTime.now();
        periodoService.validarFechaEnPeriodoAbierto(fecha);
        String glosa = "Nómina " + rol.getPeriodoMes() + " - " + rol.getEmpleadoNombre() + " (" + rol.getEmpleadoCedula() + ")";

        AsientoContable asiento = new AsientoContable(numero, fecha, glosa, "NOMINA", rol.getId());

        BigDecimal sueldoGanado = rol.getSueldoGanado();
        BigDecimal he = rol.getHorasExtrasBonos();
        BigDecimal aportePatronal = rol.getAportePatronalIess();
        BigDecimal iece = rol.getIeceSecap();
        BigDecimal dt = rol.getDecimoTerceroRol();
        BigDecimal dc = rol.getDecimoCuartoRol();
        BigDecimal fr = rol.getFondosReservaRol();
        BigDecimal provDt = rol.getProvisionDecimoTercero();
        BigDecimal provDc = rol.getProvisionDecimoCuarto();
        BigDecimal aportePersonal = rol.getAportePersonalIess();
        BigDecimal liquido = rol.getLiquidoAPagar();

        List<AsientoDetalle> detalles = new ArrayList<>();

        CuentaContable cSueldos = buscarPorCodigo("6.2.1");
        CuentaContable cIessPatronal = buscarPorCodigo("6.2.2");
        CuentaContable cBeneficios = buscarPorCodigo("6.2.3");
        CuentaContable cIece = buscarPorCodigo("6.2.10");

        BigDecimal debeSueldos = sueldoGanado.add(he);
        BigDecimal debeBeneficios = dt.add(dc).add(fr).add(provDt).add(provDc);

        if (cSueldos != null && debeSueldos.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cSueldos, debeSueldos, null, "Sueldos y salarios " + rol.getPeriodoMes()));
        }
        if (cIessPatronal != null && aportePatronal.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cIessPatronal, aportePatronal, null, "Aporte patronal IESS 11.15%"));
        }
        if (cBeneficios != null && debeBeneficios.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cBeneficios, debeBeneficios, null, "Beneficios sociales (décimos, fondos reserva, provisiones)"));
        }
        if (cIece != null && iece.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cIece, iece, null, "IECE y SECAP 1.00%"));
        }

        CuentaContable cSueldosPagar = buscarPorCodigo("2.1.3.01");
        CuentaContable cIessPagar = buscarPorCodigo("2.1.3.02");
        CuentaContable cBeneficiosPagar = buscarPorCodigo("2.1.3.03");
        CuentaContable cIecePagar = buscarPorCodigo("2.1.3.04");

        BigDecimal haberIess = aportePersonal.add(aportePatronal);
        BigDecimal haberBeneficios = provDt.add(provDc);

        if (cSueldosPagar != null && liquido.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cSueldosPagar, null, liquido, "Sueldos por pagar " + rol.getEmpleadoNombre()));
        }
        if (cIessPagar != null && haberIess.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cIessPagar, null, haberIess, "IESS por pagar (personal + patronal)"));
        }
        if (cBeneficiosPagar != null && haberBeneficios.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cBeneficiosPagar, null, haberBeneficios, "Provisiones décimos y fondos de reserva"));
        }
        if (cIecePagar != null && iece.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cIecePagar, null, iece, "IECE y SECAP por pagar"));
        }

        BigDecimal totalDebe = detalles.stream()
                .map(AsientoDetalle::getDebe)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalHaber = detalles.stream()
                .map(AsientoDetalle::getHaber)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalDebe.compareTo(totalHaber) != 0) {
            throw new IllegalStateException("Asiento de nómina no cuadrado: Debe=" + totalDebe + " Haber=" + totalHaber);
        }

        asiento.setTotalDebe(totalDebe);
        asiento.setTotalHaber(totalHaber);
        asiento.setDetalles(new ArrayList<>());
        asientoRepo.save(asiento);
        for (AsientoDetalle dd : detalles) {
            dd.setAsiento(asiento);
            asientoDetalleRepo.save(dd);
        }
        return asiento.getId();
    }

    // ---------- Contabilización automática de Nota de Crédito (SRI 04) ----------

    @Transactional
    public Long contabilizarNotaCredito(BigDecimal subtotal, BigDecimal iva, BigDecimal total,
                                        String condicionPago, boolean reingresaInventario, BigDecimal montoInventario,
                                        LocalDateTime fecha, String glosa, String usuarioEmision) {
        periodoService.validarFechaEnPeriodoAbierto(fecha != null ? fecha : LocalDateTime.now());

        String numero = "NC-" + System.currentTimeMillis();
        LocalDateTime f = fecha != null ? fecha : LocalDateTime.now();
        AsientoContable asiento = new AsientoContable(numero, f, glosa, "NOTA_CREDITO", null);

        List<AsientoDetalle> detalles = new ArrayList<>();

        CuentaContable cDev = buscarPorCodigo("4.1.2.01");
        CuentaContable cIva = buscarPorCodigo("2.1.2.01");
        CuentaContable cCxC = buscarPorCodigo("1.1.2.01");
        CuentaContable cCaja = buscarPorCodigo("1.1.1.01");
        CuentaContable cCosto = buscarPorCodigo("5.1.1.01");
        CuentaContable cInventario = buscarPorCodigo("1.1.4.01");

        BigDecimal totalDebe = BigDecimal.ZERO;
        BigDecimal totalHaber = BigDecimal.ZERO;

        if (cDev != null && subtotal.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cDev, subtotal, null, "(-) Devoluciones en ventas NC"));
            totalDebe = totalDebe.add(subtotal);
        }
        if (cIva != null && iva.compareTo(BigDecimal.ZERO) > 0) {
            detalles.add(new AsientoDetalle(asiento, cIva, iva, null, "IVA ventas por pagar (reverso NC)"));
            totalDebe = totalDebe.add(iva);
        }

        // Ajuste inventario / costo si reingresa
        BigDecimal montoInv = reingresaInventario ? nz(montoInventario) : BigDecimal.ZERO;
        if (reingresaInventario && montoInv.compareTo(BigDecimal.ZERO) > 0) {
            if (cInventario != null) {
                detalles.add(new AsientoDetalle(asiento, cInventario, montoInv, null, "Reingreso inventario NC"));
                totalDebe = totalDebe.add(montoInv);
            }
            if (cCosto != null) {
                detalles.add(new AsientoDetalle(asiento, cCosto, null, montoInv, "Reverso costo ventas NC"));
                totalHaber = totalHaber.add(montoInv);
            }
        }

        // HABER: CxC (crédito) o Caja/Bancos (contado) por el total
        BigDecimal haberTotal = total;
        if ("CREDITO".equals(condicionPago)) {
            if (cCxC != null) {
                detalles.add(new AsientoDetalle(asiento, cCxC, null, haberTotal, "Cuentas por cobrar (reverso NC)"));
                totalHaber = totalHaber.add(haberTotal);
            }
        } else {
            if (cCaja != null) {
                detalles.add(new AsientoDetalle(asiento, cCaja, null, haberTotal, "Caja (devolución efectivo NC)"));
                totalHaber = totalHaber.add(haberTotal);
            }
        }

        if (totalDebe.compareTo(totalHaber) != 0) {
            throw new IllegalStateException("Asiento de nota de crédito no cuadrado: Debe=" + totalDebe + " Haber=" + totalHaber);
        }

        asiento.setTotalDebe(totalDebe);
        asiento.setTotalHaber(totalHaber);
        asiento.setDetalles(new ArrayList<>());
        asientoRepo.save(asiento);
        for (AsientoDetalle dd : detalles) {
            dd.setAsiento(asiento);
            asientoDetalleRepo.save(dd);
        }
        return asiento.getId();
    }

    @Transactional
	public Long registrarAsientoCompra(CompraFactura compra, List<ItemFacturaExtraido> items) {
		if (compra == null) return null;
		if (asientoRepo.existsByOrigenTipoAndOrigenId("COMPRA", compra.getId())) {
			return asientoRepo.findByOrigenTipoOrderByFechaDesc("COMPRA").stream()
					.filter(a -> a.getOrigenId() != null && a.getOrigenId().equals(compra.getId()))
					.findFirst().map(AsientoContable::getId).orElse(null);
		}
		periodoService.validarFechaEnPeriodoAbierto(compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now());

		BigDecimal subtotalInventario = BigDecimal.ZERO;
		BigDecimal subtotalFlete = BigDecimal.ZERO;
		if (items != null) {
			for (ItemFacturaExtraido item : items) {
				BigDecimal sub = item.subtotalLineaNeto() != null ? item.subtotalLineaNeto() : BigDecimal.ZERO;
				if ("SERVICIO_FLETE".equals(item.tipoLinea())) {
					subtotalFlete = subtotalFlete.add(sub);
				} else {
					subtotalInventario = subtotalInventario.add(sub);
				}
			}
		}
		BigDecimal total = compra.getTotalFactura() != null ? compra.getTotalFactura() : BigDecimal.ZERO;
		BigDecimal iva = total.subtract(subtotalInventario).subtract(subtotalFlete);
		if (iva.compareTo(BigDecimal.ZERO) < 0) iva = BigDecimal.ZERO;

		String numero = "COMP-" + compra.getId();
		LocalDateTime fecha = compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now();
		AsientoContable asiento = new AsientoContable(numero, fecha,
				"Compra " + compra.getNumeroFactura() + " - " + compra.getProveedor(), "COMPRA", compra.getId());

		CuentaContable cInventario = buscarPorCodigo("1.1.4.01");
		CuentaContable cGasto = buscarPorCodigo("6.1.3");
		if (cGasto == null) cGasto = buscarPorCodigo("5.1.1.01");
		CuentaContable cIva = buscarPorCodigo("1.1.3.01");
		CuentaContable cCxp = buscarPorCodigo("2.1.1.01");
		CuentaContable cBancos = buscarPorCodigo("1.1.1.02");
		CuentaContable cCaja = buscarPorCodigo("1.1.1.01");

		String condicion = (compra.getCondicionPago() != null ? compra.getCondicionPago() : "CREDITO").toUpperCase(Locale.ROOT);
		boolean contado = condicion.contains("CONTADO") || condicion.contains("EFECTIVO") || condicion.contains("TRANSFERENCIA") || condicion.contains("TRANSFER");

		List<AsientoDetalle> detalles = new ArrayList<>();
		if (cInventario != null && subtotalInventario.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cInventario, subtotalInventario, null, "Inventario por compra"));
		}
		if (cGasto != null && subtotalFlete.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cGasto, subtotalFlete, null, "Gastos/fletes por compra"));
		}
		if (cIva != null && iva.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cIva, iva, null, "IVA compras crédito fiscal"));
		}
		// Compra base siempre contra CxP (2.1.1.01); el pago real se registra en el asiento PAGO_COMPRA separado
		if (cCxp != null && total.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cCxp, null, total, contado ? "Compra contado - CxP proveedores" : "Cuentas por pagar proveedores"));
		}

		BigDecimal totalDebe = detalles.stream().map(AsientoDetalle::getDebe).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		BigDecimal totalHaber = detalles.stream().map(AsientoDetalle::getHaber).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		BigDecimal diff = totalDebe.subtract(totalHaber).abs();
		if (diff.compareTo(new BigDecimal("0.01")) <= 0 && !detalles.isEmpty()) {
			AsientoDetalle ajuste = detalles.get(0);
			BigDecimal debeActual = ajuste.getDebe() != null ? ajuste.getDebe() : BigDecimal.ZERO;
			ajuste.setDebe(debeActual.add(totalHaber.subtract(totalDebe)));
			totalDebe = detalles.stream().map(AsientoDetalle::getDebe).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		}

		asiento.setTotalDebe(totalDebe);
		asiento.setTotalHaber(totalHaber);
		asiento.setDetalles(new ArrayList<>());
		asientoRepo.save(asiento);
		for (AsientoDetalle dd : detalles) {
			dd.setAsiento(asiento);
			asientoDetalleRepo.save(dd);
		}
		return asiento.getId();
	}

	@Transactional
	public void registrarAsientoRetencionCompra(CompraFactura compra, BigDecimal totalRetenido, BigDecimal renta, BigDecimal iva) {
		if (compra == null) return;
		if (asientoRepo.existsByOrigenTipoAndOrigenId("RETENCION_COMPRA", compra.getId())) return;
		periodoService.validarFechaEnPeriodoAbierto(compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now());
		String numero = "RET-COMP-" + compra.getId();
		LocalDateTime fecha = compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now();
		AsientoContable asiento = new AsientoContable(numero, fecha, "Retención compra " + compra.getNumeroFactura(), "RETENCION_COMPRA", compra.getId());
		List<AsientoDetalle> detalles = new ArrayList<>();
		CuentaContable cCxp = buscarPorCodigo("2.1.1.01");
		CuentaContable cRetRenta = buscarPorCodigo("2.1.2.02");
		CuentaContable cRetIva = buscarPorCodigo("2.1.2.03");
		if (cCxp != null && totalRetenido.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cCxp, totalRetenido, null, "CxP proveedores (retención)"));
		}
		if (cRetRenta != null && renta.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cRetRenta, null, renta, "Retenciones de renta por pagar"));
		}
		if (cRetIva != null && iva.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cRetIva, null, iva, "Retenciones de IVA por pagar"));
		}
		BigDecimal td = detalles.stream().map(AsientoDetalle::getDebe).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		BigDecimal th = detalles.stream().map(AsientoDetalle::getHaber).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		asiento.setTotalDebe(td);
		asiento.setTotalHaber(th);
		asiento.setDetalles(new ArrayList<>());
		asientoRepo.save(asiento);
		for (AsientoDetalle dd : detalles) { dd.setAsiento(asiento); asientoDetalleRepo.save(dd); }
	}

	@Transactional
	public void registrarAsientoPagoCompra(CompraFactura compra, BigDecimal neto, String medio, String referenciaPago, String bancoOrigen) {
		if (compra == null) return;
		if (asientoRepo.existsByOrigenTipoAndOrigenId("PAGO_COMPRA", compra.getId())) return;
		periodoService.validarFechaEnPeriodoAbierto(compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now());
		String numero = "PAG-COMP-" + compra.getId();
		LocalDateTime fecha = compra.getFechaEmision() != null ? compra.getFechaEmision() : LocalDateTime.now();
		String glosa = "Pago Compra " + compra.getNumeroFactura();
		if (medio != null && medio.toUpperCase().contains("TRANSFER") && referenciaPago != null && !referenciaPago.isBlank()) {
			glosa += " - Transf. Ref: " + referenciaPago + (bancoOrigen != null && !bancoOrigen.isBlank() ? " (" + bancoOrigen + ")" : "");
		}
		AsientoContable asiento = new AsientoContable(numero, fecha, glosa, "PAGO_COMPRA", compra.getId());
		List<AsientoDetalle> detalles = new ArrayList<>();
		CuentaContable cCxp = buscarPorCodigo("2.1.1.01");
		CuentaContable cBancos = buscarPorCodigo("1.1.1.02");
		CuentaContable cCaja = buscarPorCodigo("1.1.1.01");
		CuentaContable cCredito = (medio != null && medio.toUpperCase().contains("EFECTIVO")) ? cCaja : cBancos;
		if (cCxp != null && neto.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cCxp, neto, null, "CxP proveedores (pago)"));
		}
		if (cCredito != null && neto.compareTo(BigDecimal.ZERO) > 0) {
			detalles.add(new AsientoDetalle(asiento, cCredito, null, neto, "Bancos/Caja"));
		}
		BigDecimal td = detalles.stream().map(AsientoDetalle::getDebe).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		BigDecimal th = detalles.stream().map(AsientoDetalle::getHaber).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
		asiento.setTotalDebe(td);
		asiento.setTotalHaber(th);
		asiento.setDetalles(new ArrayList<>());
		asientoRepo.save(asiento);
		for (AsientoDetalle dd : detalles) { dd.setAsiento(asiento); asientoDetalleRepo.save(dd); }
	}

	private BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }
}
