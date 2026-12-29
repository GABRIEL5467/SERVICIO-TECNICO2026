package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.CierreCaja;
import com.taller.serviciotecnico.model.CuotaCredito;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CierreCajaRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.gastos.GastoOperativo;
import com.taller.serviciotecnico.gastos.GastoOperativoRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class CarteraService {

    private final FacturaRepository facturaRepository;
    private final AbonoFacturaRepository abonoRepository;
    private final CierreCajaRepository cierreCajaRepository;
    private final GastoOperativoRepository gastoRepository;

    public CarteraService(FacturaRepository facturaRepository, AbonoFacturaRepository abonoRepository,
                          CierreCajaRepository cierreCajaRepository, GastoOperativoRepository gastoRepository) {
        this.facturaRepository = facturaRepository;
        this.abonoRepository = abonoRepository;
        this.cierreCajaRepository = cierreCajaRepository;
        this.gastoRepository = gastoRepository;
    }

    public static final BigDecimal INTERES_CREDITO_DEFAULT = new BigDecimal("3.76");

    /** Resultado de la amortización francesa para una factura. */
    public static class PlanAmortizacion {
        public BigDecimal valorActual;        // saldo a financiar (VA)
        public BigDecimal cuotaMensual;
        public BigDecimal valorInteresTotal;
        public BigDecimal totalConInteres;
        public List<CuotaCredito> cuotas = new ArrayList<>();
    }

    /**
     * Calcula la cuota fija (Amortización Francesa / Excel PAGO) y la tabla
     * de amortización para la factura recibida. No persiste nada: solo devuelve
     * las cuotas listas para guardar.
     */
    public static PlanAmortizacion calcularAmortizacion(Factura factura) {
        PlanAmortizacion p = new PlanAmortizacion();
        BigDecimal totalFactura = factura.getTotalFactura() != null ? factura.getTotalFactura() : BigDecimal.ZERO;
        BigDecimal abono = factura.getMontoPagado() != null ? factura.getMontoPagado() : BigDecimal.ZERO;
        BigDecimal va = totalFactura.subtract(abono).setScale(2, RoundingMode.HALF_UP);
        p.valorActual = va;

        int n = factura.getNumeroCuotas() != null && factura.getNumeroCuotas() > 0 ? factura.getNumeroCuotas() : 1;
        BigDecimal pct = factura.getPorcentajeInteres() != null ? factura.getPorcentajeInteres() : INTERES_CREDITO_DEFAULT;
        BigDecimal i = pct.divide(new BigDecimal("100"), 10, RoundingMode.HALF_UP);

        BigDecimal cuotaMensual;
        if (i.compareTo(BigDecimal.ZERO) == 0) {
            cuotaMensual = va.divide(new BigDecimal(n), 2, RoundingMode.HALF_UP);
        } else {
            BigDecimal uno = BigDecimal.ONE;
            BigDecimal factor = uno.add(i).pow(n);
            BigDecimal numerador = va.multiply(i).multiply(factor);
            BigDecimal denominador = factor.subtract(uno);
            cuotaMensual = numerador.divide(denominador, 2, RoundingMode.HALF_UP);
        }
        p.cuotaMensual = cuotaMensual;

        BigDecimal saldoInsoluto = va;
        BigDecimal sumInteres = BigDecimal.ZERO;
        BigDecimal sumCuotas = BigDecimal.ZERO;

        for (int k = 1; k <= n; k++) {
            CuotaCredito cuota = new CuotaCredito();
            cuota.setFactura(factura);
            cuota.setNumeroCuota(k);
            cuota.setFechaVencimiento(factura.getFechaEmision().toLocalDate().plusMonths(k));

            BigDecimal interesMes = saldoInsoluto.multiply(i).setScale(2, RoundingMode.HALF_UP);
            BigDecimal capitalMes;
            BigDecimal cuotaTotal;

            if (k == n) {
                capitalMes = saldoInsoluto;
                cuotaTotal = capitalMes.add(interesMes);
            } else {
                capitalMes = cuotaMensual.subtract(interesMes);
                cuotaTotal = cuotaMensual;
            }
            capitalMes = capitalMes.setScale(2, RoundingMode.HALF_UP);

            cuota.setValorCapital(capitalMes);
            cuota.setValorInteres(interesMes);
            cuota.setValorCuotaTotal(cuotaTotal);
            cuota.setMontoPagado(BigDecimal.ZERO);
            cuota.setSaldoCuota(cuotaTotal);
            cuota.setEstadoCuota("PENDIENTE");

            p.cuotas.add(cuota);
            sumInteres = sumInteres.add(interesMes);
            sumCuotas = sumCuotas.add(cuotaTotal);

            saldoInsoluto = saldoInsoluto.subtract(capitalMes);
        }

        p.valorInteresTotal = sumInteres.setScale(2, RoundingMode.HALF_UP);
        p.totalConInteres = sumCuotas.setScale(2, RoundingMode.HALF_UP);
        return p;
    }

    /** Categoriza un mÒ©todo de pago SRI en efectivo / tarjetas / transferencias. */
    public static String categoriaPago(String sri) {
        if (sri == null) return "Efectivo";
        switch (sri.trim()) {
            case "19":
            case "16":
                return "Tarjetas";
            case "20":
                return "Transferencias";
            case "01":
            default:
                return "Efectivo";
        }
    }

    public CorteCaja calcularCorteCaja(LocalDate fecha) {
        LocalDateTime inicio = fecha.atStartOfDay();
        LocalDateTime fin = fecha.atTime(LocalTime.MAX);

        List<Factura> ventas = facturaRepository.findByFechaEmisionBetween(inicio, fin);
        List<AbonoFactura> abonos = abonoRepository.findByFechaAbonoBetween(inicio, fin);

        BigDecimal efectivo = BigDecimal.ZERO;
        BigDecimal transferencias = BigDecimal.ZERO;
        BigDecimal tarjetas = BigDecimal.ZERO;
        List<Transaccion> detalle = new ArrayList<>();

        for (Factura f : ventas) {
            if (f.getCondicionPago() == null || !"CONTADO".equals(f.getCondicionPago())) continue;
            if (f.getTotalFactura() == null) continue;
            String cat = categoriaPago(f.getFormaPagoSri());
            BigDecimal monto = f.getTotalFactura();
            switch (cat) {
                case "Tarjetas" -> tarjetas = tarjetas.add(monto);
                case "Transferencias" -> transferencias = transferencias.add(monto);
                default -> efectivo = efectivo.add(monto);
            }
            detalle.add(new Transaccion(
                    f.getId(),
                    "VENTA CONTADO",
                    f.getNumeroFacturaCompleto(),
                    f.getCliente() != null ? f.getCliente().getNombre() : "",
                    monto.setScale(2, RoundingMode.HALF_UP),
                    cat,
                    "Venta de contado",
                    f.getNumeroComprobanteTransferencia(),
                    f.getBancoOrigenTransferencia()));
        }

        for (AbonoFactura a : abonos) {
            if (a.getMontoAbono() == null) continue;
            String cat = categoriaPago(a.getFormaPagoSri());
            BigDecimal monto = a.getMontoAbono();
            switch (cat) {
                case "Tarjetas" -> tarjetas = tarjetas.add(monto);
                case "Transferencias" -> transferencias = transferencias.add(monto);
                default -> efectivo = efectivo.add(monto);
            }
            String ref = a.getFactura() != null ? a.getFactura().getNumeroFacturaCompleto() : "";
            String cli = a.getFactura() != null && a.getFactura().getCliente() != null
                    ? a.getFactura().getCliente().getNombre() : "";
            detalle.add(new Transaccion(
                    a.getId(),
                    "ABONO",
                    ref,
                    cli,
                    monto.setScale(2, RoundingMode.HALF_UP),
                    cat,
                    a.getNumeroComprobante() != null ? "Comp. " + a.getNumeroComprobante() : "Abono",
                    a.getNumeroComprobante(),
                    a.getBanco()));
        }

        List<GastoOperativo> gastos = gastoRepository.findByFechaBetweenOrderByFechaDesc(inicio, fin);

        BigDecimal gastosEfectivo = BigDecimal.ZERO;
        BigDecimal gastosTransferencia = BigDecimal.ZERO;
        List<GastoDelDia> listaGastos = new ArrayList<>();
        for (GastoOperativo g : gastos) {
            BigDecimal monto = g.getMonto() != null ? g.getMonto() : BigDecimal.ZERO;
            if ("EFECTIVO_GAVETA".equalsIgnoreCase(g.getMetodoPago())) {
                gastosEfectivo = gastosEfectivo.add(monto);
            } else if ("TRANSFERENCIA".equalsIgnoreCase(g.getMetodoPago())) {
                gastosTransferencia = gastosTransferencia.add(monto);
            }
            listaGastos.add(new GastoDelDia(
                    g.getId(),
                    g.getCategoria(),
                    g.getDescripcion(),
                    monto.setScale(2, RoundingMode.HALF_UP),
                    g.getMetodoPago(),
                    g.getNumeroComprobante(),
                    g.getUsuarioRegistro()));
        }

        BigDecimal efectivoNeto = efectivo.subtract(gastosEfectivo);

        BigDecimal general = efectivo.add(transferencias).add(tarjetas);
        return new CorteCaja(
                fecha,
                efectivo.setScale(2, RoundingMode.HALF_UP),
                transferencias.setScale(2, RoundingMode.HALF_UP),
                tarjetas.setScale(2, RoundingMode.HALF_UP),
                general.setScale(2, RoundingMode.HALF_UP),
                detalle,
                gastosEfectivo.setScale(2, RoundingMode.HALF_UP),
                gastosTransferencia.setScale(2, RoundingMode.HALF_UP),
                listaGastos,
                efectivoNeto.setScale(2, RoundingMode.HALF_UP));
    }

    public CierreCaja guardarCierre(LocalDate fecha, BigDecimal efectivoSistema, BigDecimal efectivoContado,
                                    BigDecimal diferencia, String observaciones, String usuarioCierre) {
        CierreCaja existente = cierreCajaRepository.findByFechaCierre(fecha).orElse(null);
        if (existente != null) {
            existente.setEfectivoSistema(efectivoSistema);
            existente.setEfectivoContado(efectivoContado);
            existente.setDiferencia(diferencia);
            existente.setObservaciones(observaciones);
            existente.setUsuarioCierre(usuarioCierre);
            existente.setFechaRegistro(LocalDateTime.now());
            return cierreCajaRepository.save(existente);
        }
        CierreCaja cierre = new CierreCaja();
        cierre.setFechaCierre(fecha);
        cierre.setEfectivoSistema(efectivoSistema);
        cierre.setEfectivoContado(efectivoContado);
        cierre.setDiferencia(diferencia);
        cierre.setObservaciones(observaciones);
        cierre.setUsuarioCierre(usuarioCierre);
        return cierreCajaRepository.save(cierre);
    }

    public Optional<CierreCaja> buscarCierrePorFecha(LocalDate fecha) {
        return cierreCajaRepository.findByFechaCierre(fecha);
    }

    public List<CierreCaja> listarCierres() {
        return cierreCajaRepository.findAllOrderByFechaDesc();
    }

    public record Transaccion(
            Long id,
            String tipo,
            String referencia,
            String cliente,
            BigDecimal monto,
            String metodoPago,
            String detalle,
            String numeroComprobante,
            String banco
    ) {}

    public record GastoDelDia(
            Long id,
            String categoria,
            String descripcion,
            BigDecimal monto,
            String metodoPago,
            String numeroComprobante,
            String usuarioRegistro
    ) {}

    public record CorteCaja(
            LocalDate fecha,
            BigDecimal totalEfectivo,
            BigDecimal totalTransferencias,
            BigDecimal totalTarjetas,
            BigDecimal totalGeneral,
            List<Transaccion> transacciones,
            BigDecimal totalGastosEfectivo,
            BigDecimal totalGastosTransferencia,
            List<GastoDelDia> listaGastosDelDia,
            BigDecimal efectivoNetoEsperadoEnGaveta
    ) {}
}
