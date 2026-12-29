package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.facturacion.AbonoResponse;
import com.taller.serviciotecnico.facturacion.CuotaResponse;
import com.taller.serviciotecnico.pdf.CarteraPdfService;
import com.taller.serviciotecnico.pdf.CorteCajaPdfService;
import com.taller.serviciotecnico.service.CarteraService;
import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.CierreCaja;
import com.taller.serviciotecnico.model.CuotaCredito;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CuotaCreditoRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/cartera")
public class CarteraController {

    private final FacturaRepository facturaRepository;
    private final AbonoFacturaRepository abonoRepository;
    private final CuotaCreditoRepository cuotaRepository;
    private final CarteraPdfService carteraPdfService;
    private final CarteraService carteraService;
    private final CorteCajaPdfService corteCajaPdfService;

    public CarteraController(FacturaRepository facturaRepository, AbonoFacturaRepository abonoRepository,
                             CuotaCreditoRepository cuotaRepository, CarteraPdfService carteraPdfService,
                             CarteraService carteraService, CorteCajaPdfService corteCajaPdfService) {
        this.facturaRepository = facturaRepository;
        this.abonoRepository = abonoRepository;
        this.cuotaRepository = cuotaRepository;
        this.carteraPdfService = carteraPdfService;
        this.carteraService = carteraService;
        this.corteCajaPdfService = corteCajaPdfService;
    }

    @GetMapping("/facturas/{facturaId}/abonos")
    public List<AbonoResponse> abonos(@PathVariable Long facturaId) {
        return abonoRepository.findByFacturaIdOrderByFechaAbonoDesc(facturaId).stream().map(AbonoResponse::from).toList();
    }

    @GetMapping("/facturas/{facturaId}/cuotas")
    public List<CuotaResponse> cuotas(@PathVariable Long facturaId) {
        return cuotaRepository.findByFacturaIdOrderByNumeroCuotaAsc(facturaId).stream().map(CuotaResponse::from).toList();
    }

    @GetMapping("/abonos/{abonoId}/pdf")
    public ResponseEntity<byte[]> pdfAbono(@PathVariable Long abonoId) {
        byte[] contenido = carteraPdfService.generarAbono(abonoId);
        String filename = "recibo-abono-" + abonoId + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, must-revalidate")
                .contentType(MediaType.APPLICATION_PDF)
                .body(contenido);
    }

    @GetMapping("/corte-caja")
    public CarteraService.CorteCaja corteCaja(@RequestParam String fecha) {
        LocalDate d = LocalDate.parse(fecha);
        return carteraService.calcularCorteCaja(d);
    }

    @PostMapping("/corte-caja")
    @Transactional
    public CierreCaja guardarCorteCaja(@RequestParam String fecha,
                                       @RequestParam BigDecimal efectivoContado,
                                       @RequestParam(required = false) String observaciones) {
        LocalDate d = LocalDate.parse(fecha);
        CarteraService.CorteCaja corte = carteraService.calcularCorteCaja(d);
        BigDecimal diferencia = efectivoContado.subtract(corte.efectivoNetoEsperadoEnGaveta());
        String usuario = usuarioActual();
        return carteraService.guardarCierre(d, corte.efectivoNetoEsperadoEnGaveta(), efectivoContado, diferencia, observaciones, usuario);
    }

    @GetMapping("/cierres")
    public List<CierreCaja> listarCierres() {
        return carteraService.listarCierres();
    }

    @GetMapping("/corte-caja/pdf")
    public ResponseEntity<byte[]> corteCajaPdf(@RequestParam String fecha,
                                               @RequestParam(required = false, defaultValue = "0.00") String efectivoContado,
                                               @RequestParam(required = false) String observaciones) {
        LocalDate d = LocalDate.parse(fecha);
        CarteraService.CorteCaja corte = carteraService.calcularCorteCaja(d);

        BigDecimal contado = new BigDecimal(efectivoContado);
        String obs = observaciones;

        // Si existe un cierre guardado para esta fecha, usar sus datos de arqueo
        var saved = carteraService.buscarCierrePorFecha(d);
        if (saved.isPresent()) {
            CierreCaja sc = saved.get();
            contado = sc.getEfectivoContado() != null ? sc.getEfectivoContado() : contado;
            obs = sc.getObservaciones() != null ? sc.getObservaciones() : obs;
        }

        BigDecimal diferencia = contado.subtract(corte.totalEfectivo());
        byte[] contenido = corteCajaPdfService.generar(d, corte, contado, diferencia, obs);
        String filename = "cierre-caja-" + fecha + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, must-revalidate")
                .contentType(MediaType.APPLICATION_PDF)
                .body(contenido);
    }

    @GetMapping("/resumen")
    public ResumenCartera resumen() {
        LocalDate hoy = LocalDate.now();
        YearMonth mes = YearMonth.from(hoy);
        List<Factura> todas = facturaRepository.findAll();
        List<Factura> pendientes = todas.stream()
                .filter(f -> f.getSaldoPendiente() != null && f.getSaldoPendiente().compareTo(BigDecimal.ZERO) > 0)
                .filter(f -> f.getEstadoFactura() == null || !"ANULADA".equals(f.getEstadoFactura()))
                .toList();
        BigDecimal totalPorCobrar = BigDecimal.ZERO;
        BigDecimal totalVencido = BigDecimal.ZERO;
        BigDecimal cobradoEsteMes = BigDecimal.ZERO;
        for (Factura f : pendientes) {
            BigDecimal saldo = f.getSaldoPendiente();
            totalPorCobrar = totalPorCobrar.add(saldo);
            if (f.getFechaVencimiento() != null && f.getFechaVencimiento().isBefore(hoy)) {
                totalVencido = totalVencido.add(saldo);
            }
        }
        for (Factura f : todas) {
            if (f.getMontoPagado() != null && f.getMontoPagado().compareTo(BigDecimal.ZERO) > 0
                    && f.getFechaEmision() != null
                    && YearMonth.from(f.getFechaEmision()).equals(mes)) {
                cobradoEsteMes = cobradoEsteMes.add(f.getMontoPagado());
            }
        }
        return new ResumenCartera(
                pendientes.size(),
                totalPorCobrar.setScale(2, RoundingMode.HALF_UP),
                totalVencido.setScale(2, RoundingMode.HALF_UP),
                cobradoEsteMes.setScale(2, RoundingMode.HALF_UP),
                pendientes.stream().map(f -> new FacturaResumenItem(
                        f.getId(),
                        f.getNumeroFacturaCompleto(),
                        f.getCliente() != null ? f.getCliente().getNombre() : "",
                        f.getCliente() != null ? f.getCliente().getNumeroIdentificacion() : "",
                        f.getCliente() != null ? f.getCliente().getId() : null,
                        f.getCliente() != null ? f.getCliente().getTelefono() : "",
                        f.getTotalFactura(),
                        f.getSaldoPendiente(),
                        f.getEstadoPago(),
                        f.getCondicionPago(),
                        f.getFechaVencimiento(),
                        f.getTotalConInteres(),
                        f.getValorCuotaMensual(),
                        f.getNumeroCuotas())).toList());
    }

    public record FacturaResumenItem(
            Long id,
            String numeroFacturaCompleto,
            String clienteNombre,
            String clienteIdentificacion,
            Long clienteId,
            String clienteTelefono,
            BigDecimal totalFactura,
            BigDecimal saldoPendiente,
            String estadoPago,
            String condicionPago,
            LocalDate fechaVencimiento,
            BigDecimal totalConInteres,
            BigDecimal valorCuotaMensual,
            Integer numeroCuotas
    ) {}

    public record ResumenCartera(
            int totalFacturasPendientes,
            BigDecimal totalPorCobrar,
            BigDecimal totalVencido,
            BigDecimal cobradoEsteMes,
            List<FacturaResumenItem> facturasPendientes
    ) {}

    @PostMapping("/facturas/{facturaId}/abonos")
    @Transactional
    public ResponseEntity<?> registrarAbono(@PathVariable Long facturaId, @RequestBody AbonoFactura abono) {
        Factura f = facturaRepository.findById(facturaId).orElse(null);
        if (f == null) return ResponseEntity.notFound().build();
        BigDecimal saldo = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;
        if (abono.getMontoAbono() == null || abono.getMontoAbono().compareTo(BigDecimal.ZERO) <= 0 || abono.getMontoAbono().compareTo(saldo) > 0) {
            return ResponseEntity.badRequest().body("Monto inválido");
        }
        abono.setFactura(f);
        abonoRepository.save(abono);
        // Aplicar pago a cuotas en orden cronológico
        List<CuotaCredito> cuotas = cuotaRepository.findByFacturaIdOrderByNumeroCuotaAsc(facturaId);
        BigDecimal restante = abono.getMontoAbono();
        for (CuotaCredito c : cuotas) {
            if (restante.compareTo(BigDecimal.ZERO) <= 0) break;
            BigDecimal saldoCuota = c.getSaldoCuota() != null ? c.getSaldoCuota() : BigDecimal.ZERO;
            if (saldoCuota.compareTo(BigDecimal.ZERO) <= 0) continue;
            BigDecimal aplicar = restante.compareTo(saldoCuota) >= 0 ? saldoCuota : restante;
            c.setMontoPagado((c.getMontoPagado() != null ? c.getMontoPagado() : BigDecimal.ZERO).add(aplicar));
            c.setSaldoCuota(saldoCuota.subtract(aplicar));
            c.setEstadoCuota(c.getSaldoCuota().compareTo(BigDecimal.ZERO) == 0 ? "PAGADA" : "PARCIAL");
            cuotaRepository.save(c);
            restante = restante.subtract(aplicar);
        }
        f.setMontoPagado((f.getMontoPagado() != null ? f.getMontoPagado() : BigDecimal.ZERO).add(abono.getMontoAbono()));
        f.setSaldoPendiente(saldo.subtract(abono.getMontoAbono()));
        f.setEstadoPago(f.getSaldoPendiente().compareTo(BigDecimal.ZERO) == 0 ? "PAGADA" : "PARCIAL");
        facturaRepository.save(f);
        return ResponseEntity.ok(AbonoResponse.from(abono));
    }

    private String usuarioActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() != null && auth.isAuthenticated()) {
            return auth.getName();
        }
        return "Sistema";
    }
}
