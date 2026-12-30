package com.taller.serviciotecnico.contabilidad;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.math.BigDecimal;

@Service
public class PeriodoContableService {

    private final PeriodoContableRepository repo;
    private final AsientoContableRepository asientoRepo;
    private final AsientoDetalleRepository asientoDetalleRepo;
    private final CuentaContableRepository cuentaRepo;

    public PeriodoContableService(PeriodoContableRepository repo, AsientoContableRepository asientoRepo, AsientoDetalleRepository asientoDetalleRepo, CuentaContableRepository cuentaRepo) {
        this.repo = repo;
        this.asientoRepo = asientoRepo;
        this.asientoDetalleRepo = asientoDetalleRepo;
        this.cuentaRepo = cuentaRepo;
    }

    @Transactional
    public PeriodoContable ensurePeriodo(String periodo) {
        return repo.findByPeriodo(periodo).orElseGet(() -> repo.save(new PeriodoContable(periodo)));
    }

    private CuentaContable buscarPorCodigo(String codigo) {
        return cuentaRepo.findByCodigo(codigo).orElse(null);
    }

    public void validarFechaEnPeriodoAbierto(LocalDateTime fecha) {
        if (fecha == null) return;
        String periodo = fecha.format(DateTimeFormatter.ofPattern("yyyy-MM"));
        repo.findByPeriodo(periodo).ifPresent(p -> {
            if ("CERRADO".equalsIgnoreCase(p.getEstado())) {
                throw new IllegalArgumentException("El período contable " + periodo + " ya está CERRADO y declarado al SRI. No se permiten registrar ni anular movimientos en ese mes.");
            }
        });
    }

    public List<PeriodoContable> listar() {
        // Generar mes actual si no existe
        String mesActual = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM"));
        ensurePeriodo(mesActual);
        return repo.findAll().stream()
            .sorted(Comparator.comparing(PeriodoContable::getPeriodo).reversed())
            .toList();
    }

    @Transactional
    public PeriodoContable cerrar(String periodo, String usuario, String obs) {
        PeriodoContable p = ensurePeriodo(periodo);
        // Verificar asientos cuadrados
        LocalDate inicio = LocalDate.parse(periodo + "-01");
        LocalDate fin = inicio.plusMonths(1).minusDays(1);
        LocalDateTime desde = inicio.atStartOfDay();
        LocalDateTime hasta = fin.atTime(23, 59, 59);
        for (AsientoContable a : asientoRepo.findAll()) {
            if (a.getFecha() == null || a.getFecha().isBefore(desde) || a.getFecha().isAfter(hasta)) continue;
            if (a.getTotalDebe() == null || a.getTotalHaber() == null || a.getTotalDebe().compareTo(a.getTotalHaber()) != 0) {
                throw new IllegalArgumentException("Existen asientos descuadrados en el período " + periodo + ": " + a.getNumeroAsiento());
            }
        }
        p.setEstado("CERRADO");
        p.setFechaCierre(LocalDateTime.now());
        p.setUsuarioCierre(usuario);
        p.setObservacion(obs);
        return repo.save(p);
    }

    @Transactional
    public PeriodoContable reabrir(String periodo, String obs) {
        PeriodoContable p = repo.findByPeriodo(periodo).orElseThrow(() -> new IllegalArgumentException("Período no encontrado: " + periodo));
        p.setEstado("ABIERTO");
        p.setFechaCierre(null);
        p.setObservacion((p.getObservacion() == null ? "" : p.getObservacion() + " | ") + "Reabierto: " + obs);
        return repo.save(p);
    }

    @Transactional
    public Map<String, Object> cierreAnual(int anio, String usuario) {
        LocalDateTime desde = LocalDate.of(anio, 1, 1).atStartOfDay();
        LocalDateTime hasta = LocalDate.of(anio, 12, 31).atTime(23, 59, 59);

        CuentaContable cUtilidad = buscarPorCodigo("3.2.2");
        if (cUtilidad == null) {
            throw new IllegalStateException("No existe la cuenta 3.2.2 Resultado del ejercicio en el plan de cuentas");
        }

        List<Object[]> saldos = asientoDetalleRepo.saldosPorCuentaEntre(desde, hasta);
        List<AsientoDetalle> detalles = new ArrayList<>();
        BigDecimal totalDebe = BigDecimal.ZERO;
        BigDecimal totalHaber = BigDecimal.ZERO;

        for (Object[] fila : saldos) {
            Long cuentaId = ((Number) fila[0]).longValue();
            BigDecimal debe = fila[1] != null ? (BigDecimal) fila[1] : BigDecimal.ZERO;
            BigDecimal haber = fila[2] != null ? (BigDecimal) fila[2] : BigDecimal.ZERO;
            if (debe.compareTo(BigDecimal.ZERO) == 0 && haber.compareTo(BigDecimal.ZERO) == 0) continue;

            CuentaContable c = cuentaRepo.findById(cuentaId).orElse(null);
            if (c == null || c.getCodigo() == null) continue;
            String cod = c.getCodigo();
            boolean esIngreso = cod.startsWith("4.");
            boolean esCostoGasto = cod.startsWith("5.") || cod.startsWith("6.");
            if (!esIngreso && !esCostoGasto) continue;

            if (esIngreso) {
                // Balance acreedor (ingreso): se debe la cuenta y se acredita utilidad
                BigDecimal neto = haber.subtract(debe);
                if (neto.compareTo(BigDecimal.ZERO) > 0) {
                    detalles.add(new AsientoDetalle(null, c, neto, null, "Cierre ingresos " + cod));
                    totalDebe = totalDebe.add(neto);
                    totalHaber = totalHaber.add(neto);
                }
            } else {
                // Balance deudor (costo/gasto): se acredita la cuenta y se debe utilidad
                BigDecimal neto = debe.subtract(haber);
                if (neto.compareTo(BigDecimal.ZERO) > 0) {
                    detalles.add(new AsientoDetalle(null, c, null, neto, "Cierre costos/gastos " + cod));
                    totalDebe = totalDebe.add(neto);
                    totalHaber = totalHaber.add(neto);
                }
            }
        }

        BigDecimal utilidadNeta = totalHaber.subtract(totalDebe);
        if (utilidadNeta.compareTo(BigDecimal.ZERO) != 0) {
            if (utilidadNeta.compareTo(BigDecimal.ZERO) > 0) {
                detalles.add(new AsientoDetalle(null, cUtilidad, null, utilidadNeta, "Resultado del ejercicio " + anio));
            } else {
                detalles.add(new AsientoDetalle(null, cUtilidad, utilidadNeta.negate(), null, "Pérdida del ejercicio " + anio));
            }
        }

        String numero = "CIERRE-" + anio;
        AsientoContable asiento = new AsientoContable(numero, hasta, "Asiento de cierre del ejercicio " + anio, "CIERRE_ANUAL", null);
        asiento.setTotalDebe(totalDebe);
        asiento.setTotalHaber(totalHaber);
        asiento.setDetalles(new ArrayList<>());
        asientoRepo.save(asiento);
        for (AsientoDetalle dd : detalles) {
            dd.setAsiento(asiento);
            asientoDetalleRepo.save(dd);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("asientoId", asiento.getId());
        result.put("numeroAsiento", asiento.getNumeroAsiento());
        result.put("fecha", hasta.toString());
        result.put("utilidadNeta", utilidadNeta);
        result.put("totalDebe", totalDebe);
        result.put("totalHaber", totalHaber);
        result.put("mensaje", "Asiento de cierre generado para el ejercicio " + anio);
        return result;
    }
}
