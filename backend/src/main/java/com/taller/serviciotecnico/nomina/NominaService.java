package com.taller.serviciotecnico.nomina;

import com.taller.serviciotecnico.contabilidad.ContabilidadService;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class NominaService {

    public static final BigDecimal SBU = new BigDecimal("482.00");
    public static final BigDecimal IEES_PERSONAL = new BigDecimal("0.0945");
    public static final BigDecimal IEES_PATRONAL = new BigDecimal("0.1115");
    public static final BigDecimal IECE_SECAP = new BigDecimal("0.0100");
    public static final BigDecimal DECIMO_TERCERO_PORC = new BigDecimal("0.0833");
    public static final BigDecimal DECIMO_CUARTO_MENSUAL = SBU.divide(new BigDecimal(12), 2, BigDecimal.ROUND_HALF_UP);

    private final EmpleadoRepository empleadoRepo;
    private final RolPagoRepository rolRepo;
    private final ContabilidadService contabilidadService;

    public NominaService(EmpleadoRepository empleadoRepo,
                         RolPagoRepository rolRepo,
                         ContabilidadService contabilidadService) {
        this.empleadoRepo = empleadoRepo;
        this.rolRepo = rolRepo;
        this.contabilidadService = contabilidadService;
    }

    private String usuarioActual() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "Sistema";
    }

    /* ==================== EMPLEADOS ==================== */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarEmpleados(String buscar) {
        List<Empleado> lista;
        if (buscar != null && !buscar.isBlank()) {
            lista = empleadoRepo.findByNombresApellidosContainingIgnoreCaseOrCedulaContainingIgnoreCase(buscar, buscar);
        } else {
            lista = empleadoRepo.findByActivoTrueOrderByNombresApellidosAsc();
        }
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (Empleado e : lista) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", e.getId());
            m.put("cedula", e.getCedula());
            m.put("nombresApellidos", e.getNombresApellidos());
            m.put("cargo", e.getCargo());
            m.put("fechaIngreso", e.getFechaIngreso() != null ? e.getFechaIngreso().toString() : null);
            m.put("sueldoBase", e.getSueldoBase());
            m.put("acumulaDecimos", e.getAcumulaDecimos());
            m.put("acumulaFondosReserva", e.getAcumulaFondosReserva());
            m.put("activo", e.getActivo());
            m.put("mesesLaborados", mesesLaborados(e.getFechaIngreso()));
            resultado.add(m);
        }
        return resultado;
    }

    @Transactional
    public Map<String, Object> crearEmpleado(Map<String, Object> request) {
        String cedula = (String) request.get("cedula");
        String nombresApellidos = (String) request.get("nombresApellidos");
        String cargo = (String) request.get("cargo");
        String fechaIngresoStr = (String) request.get("fechaIngreso");
        BigDecimal sueldoBase = new BigDecimal(request.get("sueldoBase").toString());
        Boolean acumulaDecimos = request.get("acumulaDecimos") != null ? Boolean.valueOf(request.get("acumulaDecimos").toString()) : true;
        Boolean acumulaFondosReserva = request.get("acumulaFondosReserva") != null ? Boolean.valueOf(request.get("acumulaFondosReserva").toString()) : false;

        if (cedula == null || cedula.isBlank()) throw new IllegalArgumentException("Cédula obligatoria");
        if (nombresApellidos == null || nombresApellidos.isBlank()) throw new IllegalArgumentException("Nombres y apellidos obligatorios");
        if (sueldoBase.compareTo(SBU) < 0) throw new IllegalArgumentException("El sueldo base no puede ser inferior al SBU ($482.00)");

        if (empleadoRepo.existsByCedula(cedula)) {
            throw new IllegalArgumentException("Ya existe un empleado con cédula " + cedula);
        }

        LocalDate fechaIngreso = fechaIngresoStr != null ? LocalDate.parse(fechaIngresoStr) : LocalDate.now();

        Empleado e = new Empleado(cedula, nombresApellidos, cargo, fechaIngreso, sueldoBase, acumulaDecimos, acumulaFondosReserva, true);
        e = empleadoRepo.save(e);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("id", e.getId());
        resp.put("cedula", e.getCedula());
        resp.put("nombresApellidos", e.getNombresApellidos());
        resp.put("ok", true);
        return resp;
    }

    /* ==================== ROLES DE PAGO ==================== */

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarRoles(String periodoMes, String estado) {
        List<RolPago> lista;
        if (periodoMes != null && !periodoMes.isBlank()) {
            lista = rolRepo.findByPeriodoMesOrderByEmpleadoNombreAsc(periodoMes);
        } else if (estado != null && !estado.isBlank()) {
            lista = rolRepo.findByEstadoOrderByPeriodoMesDescEmpleadoNombreAsc(estado);
        } else {
            lista = rolRepo.findAll();
        }
        List<Map<String, Object>> resultado = new ArrayList<>();
        for (RolPago r : lista) {
            resultado.add(toMap(r));
        }
        resultado.sort((a, b) -> {
            String pm1 = (String) a.get("periodoMes");
            String pm2 = (String) b.get("periodoMes");
            int cmp = pm2.compareTo(pm1);
            if (cmp != 0) return cmp;
            return String.valueOf(a.get("empleadoNombre")).compareTo(String.valueOf(b.get("empleadoNombre")));
        });
        return resultado;
    }

    @Transactional
    public Map<String, Object> procesarEmpleado(Long empleadoId, String periodoMes,
                                                BigDecimal horasExtrasBonos,
                                                BigDecimal decimoTerceroRol,
                                                BigDecimal decimoCuartoRol,
                                                BigDecimal fondosReservaRol,
                                                BigDecimal anticiposPrestamos) {
        Empleado emp = empleadoRepo.findById(empleadoId)
                .orElseThrow(() -> new IllegalArgumentException("Empleado no encontrado: " + empleadoId));

        if (rolRepo.existsByPeriodoMesAndEmpleadoId(periodoMes, empleadoId)) {
            throw new IllegalArgumentException("Ya existe un rol procesado para " + emp.getNombresApellidos() + " en " + periodoMes);
        }

        BigDecimal sueldoBase = emp.getSueldoBase() != null ? emp.getSueldoBase() : SBU;
        BigDecimal sueldoGanado = sueldoBase;
        BigDecimal he = horasExtrasBonos != null ? horasExtrasBonos : BigDecimal.ZERO;
        BigDecimal dt = decimoTerceroRol != null ? decimoTerceroRol : BigDecimal.ZERO;
        BigDecimal dc = decimoCuartoRol != null ? decimoCuartoRol : BigDecimal.ZERO;
        BigDecimal fr = fondosReservaRol != null ? fondosReservaRol : BigDecimal.ZERO;
        BigDecimal ant = anticiposPrestamos != null ? anticiposPrestamos : BigDecimal.ZERO;

        BigDecimal ingresosGravados = sueldoGanado.add(he);

        BigDecimal aportePersonalIess = ingresosGravados.multiply(IEES_PERSONAL).setScale(2, BigDecimal.ROUND_HALF_UP);
        BigDecimal totalIngresos = sueldoGanado.add(he).add(dt).add(dc).add(fr);
        BigDecimal totalEgresos = aportePersonalIess.add(ant);
        BigDecimal liquidoAPagar = totalIngresos.subtract(totalEgresos);

        BigDecimal aportePatronalIess = ingresosGravados.multiply(IEES_PATRONAL).setScale(2, BigDecimal.ROUND_HALF_UP);
        BigDecimal ieceSecap = ingresosGravados.multiply(IECE_SECAP).setScale(2, BigDecimal.ROUND_HALF_UP);

        BigDecimal provisionDecimoTercero = BigDecimal.ZERO;
        BigDecimal provisionDecimoCuarto = BigDecimal.ZERO;
        boolean acumulaDecimos = emp.getAcumulaDecimos() != null && emp.getAcumulaDecimos();
        boolean recibeMensualizado = dt.compareTo(BigDecimal.ZERO) > 0 || dc.compareTo(BigDecimal.ZERO) > 0 || fr.compareTo(BigDecimal.ZERO) > 0;
        if (acumulaDecimos && !recibeMensualizado) {
            provisionDecimoTercero = sueldoBase.multiply(DECIMO_TERCERO_PORC).divide(new BigDecimal(12), 2, BigDecimal.ROUND_HALF_UP);
            provisionDecimoCuarto = DECIMO_CUARTO_MENSUAL;
        }

        RolPago rol = new RolPago(periodoMes, empleadoId, emp.getNombresApellidos(), emp.getCedula());
        rol.setSueldoGanado(sueldoGanado);
        rol.setHorasExtrasBonos(he);
        rol.setDecimoTerceroRol(dt);
        rol.setDecimoCuartoRol(dc);
        rol.setFondosReservaRol(fr);
        rol.setTotalIngresos(totalIngresos);
        rol.setAportePersonalIess(aportePersonalIess);
        rol.setAnticiposPrestamos(ant);
        rol.setTotalEgresos(totalEgresos);
        rol.setLiquidoAPagar(liquidoAPagar);
        rol.setAportePatronalIess(aportePatronalIess);
        rol.setIeceSecap(ieceSecap);
        rol.setProvisionDecimoTercero(provisionDecimoTercero);
        rol.setProvisionDecimoCuarto(provisionDecimoCuarto);
        rol.setEstado("PROCESADO");
        rol.setUsuarioRegistro(usuarioActual());

        rol = rolRepo.save(rol);

        Long asientoId = contabilidadService.contabilizarRolPago(rol);
        rol.setAsientoContableId(asientoId);
        rol = rolRepo.save(rol);

        Map<String, Object> resp = toMap(rol);
        resp.put("asientoContableId", asientoId);
        resp.put("ok", true);
        return resp;
    }

    @Transactional
    public Map<String, Object> procesarMes(String periodoMes) {
        List<Empleado> empleados = empleadoRepo.findByActivoTrueOrderByNombresApellidosAsc();
        List<Map<String, Object>> resultados = new ArrayList<>();
        BigDecimal totalLiquido = BigDecimal.ZERO;
        BigDecimal totalIngresos = BigDecimal.ZERO;
        BigDecimal totalIessPersonal = BigDecimal.ZERO;
        BigDecimal totalIessPatronal = BigDecimal.ZERO;

        for (Empleado emp : empleados) {
            if (rolRepo.existsByPeriodoMesAndEmpleadoId(periodoMes, emp.getId())) continue;

            BigDecimal horasExtras = BigDecimal.ZERO;
            BigDecimal dt = BigDecimal.ZERO;
            BigDecimal dc = BigDecimal.ZERO;
            BigDecimal fr = BigDecimal.ZERO;
            BigDecimal ant = BigDecimal.ZERO;

            boolean acumulaDecimos = emp.getAcumulaDecimos() != null && emp.getAcumulaDecimos();

            if (acumulaDecimos) {
                if (periodoMes.endsWith("-12")) {
                    dt = emp.getSueldoBase() != null
                            ? emp.getSueldoBase().multiply(DECIMO_TERCERO_PORC).setScale(2, BigDecimal.ROUND_HALF_UP)
                            : BigDecimal.ZERO;
                }
                if (periodoMes.endsWith("-03") || periodoMes.endsWith("-12")) {
                    dc = DECIMO_CUARTO_MENSUAL;
                }
            }
            if (emp.getAcumulaFondosReserva() != null && emp.getAcumulaFondosReserva()) {
                int meses = mesesLaborados(emp.getFechaIngreso());
                if (meses >= 13) {
                    fr = emp.getSueldoBase() != null
                            ? emp.getSueldoBase().multiply(DECIMO_TERCERO_PORC).divide(new BigDecimal(12), 2, BigDecimal.ROUND_HALF_UP)
                            : BigDecimal.ZERO;
                }
            }

            Map<String, Object> r = procesarEmpleado(emp.getId(), periodoMes, horasExtras, dt, dc, fr, ant);
            resultados.add(r);
            totalLiquido = totalLiquido.add((BigDecimal) r.get("liquidoAPagar"));
            totalIngresos = totalIngresos.add((BigDecimal) r.get("totalIngresos"));
            totalIessPersonal = totalIessPersonal.add((BigDecimal) r.get("aportePersonalIess"));
            totalIessPatronal = totalIessPatronal.add((BigDecimal) r.get("aportePatronalIess"));
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("periodoMes", periodoMes);
        resp.put("empleadosProcesados", resultados.size());
        resp.put("roles", resultados);
        resp.put("totalLiquidoAPagar", totalLiquido);
        resp.put("totalIngresos", totalIngresos);
        resp.put("totalAportePersonalIess", totalIessPersonal);
        resp.put("totalAportePatronalIess", totalIessPatronal);
        resp.put("ok", true);
        return resp;
    }

    @Transactional
    public void marcarPagado(Long rolId) {
        RolPago rol = rolRepo.findById(rolId)
                .orElseThrow(() -> new IllegalArgumentException("Rol de pago no encontrado: " + rolId));
        rol.setEstado("PAGADO");
        rolRepo.save(rol);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerRol(Long rolId) {
        RolPago rol = rolRepo.findById(rolId)
                .orElseThrow(() -> new IllegalArgumentException("Rol de pago no encontrado: " + rolId));
        return toMap(rol);
    }

    /* ==================== HELPERS ==================== */

    private int mesesLaborados(LocalDate fechaIngreso) {
        if (fechaIngreso == null) return 0;
        LocalDate hoy = LocalDate.now();
        return Period.between(fechaIngreso, hoy).getMonths() + Period.between(fechaIngreso, hoy).getYears() * 12;
    }

    private Map<String, Object> toMap(RolPago r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("periodoMes", r.getPeriodoMes());
        m.put("empleadoId", r.getEmpleadoId());
        m.put("empleadoNombre", r.getEmpleadoNombre());
        m.put("empleadoCedula", r.getEmpleadoCedula());
        m.put("sueldoGanado", r.getSueldoGanado());
        m.put("horasExtrasBonos", r.getHorasExtrasBonos());
        m.put("decimoTerceroRol", r.getDecimoTerceroRol());
        m.put("decimoCuartoRol", r.getDecimoCuartoRol());
        m.put("fondosReservaRol", r.getFondosReservaRol());
        m.put("totalIngresos", r.getTotalIngresos());
        m.put("aportePersonalIess", r.getAportePersonalIess());
        m.put("anticiposPrestamos", r.getAnticiposPrestamos());
        m.put("totalEgresos", r.getTotalEgresos());
        m.put("liquidoAPagar", r.getLiquidoAPagar());
        m.put("aportePatronalIess", r.getAportePatronalIess());
        m.put("ieceSecap", r.getIeceSecap());
        m.put("provisionDecimoTercero", r.getProvisionDecimoTercero());
        m.put("provisionDecimoCuarto", r.getProvisionDecimoCuarto());
        m.put("estado", r.getEstado());
        m.put("fechaProcesamiento", r.getFechaProcesamiento() != null ? r.getFechaProcesamiento().toString() : null);
        m.put("asientoContableId", r.getAsientoContableId());
        return m;
    }
}
