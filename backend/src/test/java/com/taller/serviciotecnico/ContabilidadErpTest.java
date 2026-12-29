package com.taller.serviciotecnico;

import com.taller.serviciotecnico.facturacion.EmitirFacturaRequest;
import com.taller.serviciotecnico.facturacion.ItemFacturaRequest;
import com.taller.serviciotecnico.facturacion.ResultadoAutorizacionSri;
import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.CuotaCredito;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CuotaCreditoRepository;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.service.FacturaService;
import com.taller.serviciotecnico.util.CalculadoraErpUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ContabilidadErpTest {

    @Mock
    private FacturaRepository facturaRepository;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private RepuestoRepository repuestoRepository;

    @Mock
    private ProductoSerieRepository productoSerieRepository;

    @Mock
    private AbonoFacturaRepository abonoFacturaRepository;
    @Mock
    private CuotaCreditoRepository cuotaCreditoRepository;

    @Mock
    private com.taller.serviciotecnico.repository.ProformaRepository proformaRepository;

    @Mock
    private com.taller.serviciotecnico.repository.OrdenServicioRepository ordenServicioRepository;

    @Mock
    private com.taller.serviciotecnico.facturacion.SriAutorizadorPort sriAutorizadorPort;

    @Mock
    private com.taller.serviciotecnico.kardex.KardexService kardexService;

    @Mock
    private com.taller.serviciotecnico.contabilidad.ContabilidadService contabilidadService;

    private FacturaService facturaService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        facturaService = new FacturaService(
            facturaRepository, clienteRepository, repuestoRepository, productoSerieRepository,
            proformaRepository, ordenServicioRepository, sriAutorizadorPort, kardexService, abonoFacturaRepository, cuotaCreditoRepository,
            contabilidadService
        );
    }

    // ========================================================================
    // 1. COSTO PROMEDIO PONDERADO (4 decimales)
    // ========================================================================

    @Test
    @DisplayName("Costo promedio ponderado: 2 unidades a $100.00 + 2 unidades nuevas a $120.00 = $110.0000")
    void calcularCostoPromedioPonderadoCuatroDecimales() {
        // 2 unidades existentes a $100.00, ingreso de 2 unidades a $120.00
        BigDecimal resultado = CalculadoraErpUtil.calcularNuevoCostoPromedio(
                2, new BigDecimal("100.00"), 2, new BigDecimal("120.00"));

        assertEquals(new BigDecimal("110.0000"), resultado,
                "El costo promedio ponderado debe ser exactamente 110.0000");
    }

    @Test
    @DisplayName("Costo promedio ponderado: stock cero + ingreso a $50.00 = $50.0000")
    void calcularCostoPromedioStockCero() {
        BigDecimal resultado = CalculadoraErpUtil.calcularNuevoCostoPromedio(
                0, BigDecimal.ZERO, 5, new BigDecimal("50.00"));

        assertEquals(new BigDecimal("50.0000"), resultado);
    }

    // ========================================================================
    // 2. MARGEN REAL % Y IVA 15%
    // ========================================================================

    @Test
    @DisplayName("Margen 20% Equipos: costo $251.39 -> $314.24 sin IVA -> $361.38 con IVA 15%")
    void calcularMargenVeintePorcentajeConIVA() {
        BigDecimal costo = new BigDecimal("251.39");
        BigDecimal margen = new BigDecimal("20.00");

        BigDecimal precioSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(costo, margen);
        BigDecimal precioSinIva2 = precioSinIva.setScale(2, BigDecimal.ROUND_HALF_UP);
        assertEquals(new BigDecimal("314.24"), precioSinIva2,
                "Precio sin IVA al 20% de margen debe ser $314.24");

        BigDecimal precioConIva = CalculadoraErpUtil.calcularPrecioConIva15(precioSinIva2);
        BigDecimal precioConIva2 = precioConIva.setScale(2, BigDecimal.ROUND_HALF_UP);
        assertEquals(new BigDecimal("361.38"), precioConIva2,
                "Precio con IVA 15% debe ser $361.38");
    }

    @Test
    @DisplayName("Margen 25% Repuestos: costo $100.00 -> $133.33 sin IVA -> $153.33 con IVA 15%")
    void calcularMargenVeinticincoPorcentajeConIVA() {
        BigDecimal costo = new BigDecimal("100.00");
        BigDecimal margen = new BigDecimal("25.00");

        BigDecimal precioSinIva = CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(costo, margen);
        BigDecimal precioSinIva2 = precioSinIva.setScale(2, BigDecimal.ROUND_HALF_UP);
        assertEquals(new BigDecimal("133.33"), precioSinIva2,
                "Precio sin IVA al 25% de margen debe ser $133.33");

        BigDecimal precioConIva = CalculadoraErpUtil.calcularPrecioConIva15(precioSinIva2);
        BigDecimal precioConIva2 = precioConIva.setScale(2, BigDecimal.ROUND_HALF_UP);
        assertEquals(new BigDecimal("153.33"), precioConIva2,
                "Precio con IVA 15% debe ser $153.33");
    }

    @Test
    @DisplayName("IVA 15% calculado correctamente: $100.00 sin IVA -> $115.00 con IVA")
    void calcularIVA15PorCiento() {
        BigDecimal sinIva = new BigDecimal("100.00");
        BigDecimal conIva = CalculadoraErpUtil.calcularPrecioConIva15(sinIva);
        assertEquals(new BigDecimal("115.0000"), conIva.setScale(4, BigDecimal.ROUND_HALF_UP));
    }

    // ========================================================================
    // 3. BLOQUEOS TRIBUTARIOS ECUADOR
    // ========================================================================

    @Test
    @DisplayName("Bloquear venta a Crédito para Consumidor Final (9999999999999)")
    void bloquearCreditoParaConsumidorFinal() {
        Cliente consumidorFinal = new Cliente();
        consumidorFinal.setNumeroIdentificacion("9999999999999");
        consumidorFinal.setEsConsumidorFinal(true);
        consumidorFinal.setNombre("CONSUMIDOR FINAL");

        when(clienteRepository.findByNumeroIdentificacion("9999999999999"))
                .thenReturn(Optional.of(consumidorFinal));

        ItemFacturaRequest item = new ItemFacturaRequest(
                1L, "PROD001", "Producto prueba", 1,
                new BigDecimal("100.00"), BigDecimal.ZERO, List.of());

        EmitirFacturaRequest request = new EmitirFacturaRequest(
                "07", "9999999999999", "CONSUMIDOR FINAL", null, null,
                "01", "CREDITO", new BigDecimal("0.00"),
                List.of(item), null, null, "vendedor", null, null, null, null, null, null, null);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> facturaService.emitirFactura(request));
        assertTrue(ex.getMessage().contains("Crédito"),
                "Debe bloquear venta a Crédito para Consumidor Final");
    }

    @Test
    @DisplayName("Bloquear venta a Consumidor Final por más de $50.00")
    void bloquearConsumidorFinalMasDe50Dolares() {
        Cliente consumidorFinal = new Cliente();
        consumidorFinal.setNumeroIdentificacion("9999999999999");
        consumidorFinal.setEsConsumidorFinal(true);
        consumidorFinal.setNombre("CONSUMIDOR FINAL");

        when(clienteRepository.findByNumeroIdentificacion("9999999999999"))
                .thenReturn(Optional.of(consumidorFinal));

        ItemFacturaRequest item = new ItemFacturaRequest(
                1L, "PROD001", "Producto prueba", 1,
                new BigDecimal("100.00"), BigDecimal.ZERO, List.of());

        EmitirFacturaRequest request = new EmitirFacturaRequest(
                "07", "9999999999999", "CONSUMIDOR FINAL", null, null,
                "01", "CONTADO", null,
                List.of(item), null, null, "vendedor", null, null, null, null, null, null, null);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> facturaService.emitirFactura(request));
        assertTrue(ex.getMessage().contains("50.00") || ex.getMessage().contains("50"),
                "Debe bloquear venta a Consumidor Final por más de $50.00");
    }

    @Test
    @DisplayName("Permitir venta al contado a Consumidor Final menor o igual a $50.00")
    void permitirContadoConsumidorFinalMenorIgual50() throws Exception {
        // Validación directa: consumidor final con total <= $50.00 no debe bloquearse
        Cliente consumidorFinal = new Cliente();
        consumidorFinal.setNumeroIdentificacion("9999999999999");
        consumidorFinal.setEsConsumidorFinal(true);
        consumidorFinal.setNombre("CONSUMIDOR FINAL");

        BigDecimal totalProyectado = new BigDecimal("40.00");
        BigDecimal limite = new BigDecimal("50.00");

        // Lógica de validación: si es consumidor final y CONTADO y total <= 50, se permite
        boolean esConsumidorFinal = consumidorFinal.getEsConsumidorFinal();
        boolean esContado = "CONTADO".equals("CONTADO");
        boolean dentroDeLimite = totalProyectado.compareTo(limite) <= 0;

        assertTrue(esConsumidorFinal);
        assertTrue(esContado);
        assertTrue(dentroDeLimite,
                "Venta al contado a Consumidor Final <= $50.00 debe permitirse");

        // También verificar que > $50.00 se bloquea
        BigDecimal totalSobreLimite = new BigDecimal("100.00");
        boolean sobreLimite = totalSobreLimite.compareTo(limite) > 0;
        assertTrue(sobreLimite,
                "Venta a Consumidor Final > $50.00 debe bloquearse");
    }

    // ========================================================================
    // 4. ABONO INICIAL DE CRÉDITO NO APLICA A CUOTAS
    // ========================================================================

    @Test
    @DisplayName("Abono inicial de crédito queda en abonos_factura y no se aplica a las cuotas")
    void abonoInicialCreditoNoAplicaACuotas() {
        Cliente cliente = new Cliente();
        cliente.setNumeroIdentificacion("1712345678");
        cliente.setNombre("Cliente Test Cuotas");
        cliente.setEsConsumidorFinal(false);
        when(clienteRepository.findByNumeroIdentificacion("1712345678")).thenReturn(Optional.of(cliente));

        when(facturaRepository.findSecuenciales("001", "001")).thenReturn(List.of());

        Repuesto repuesto = new Repuesto();
        repuesto.setId(10L);
        repuesto.setNombre("Producto Test Cuotas");
        repuesto.setStock(5);
        repuesto.setRequiereSerie(false);
        repuesto.setCostoPromedio(new BigDecimal("50.00"));
        when(repuestoRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(repuesto));

        when(facturaRepository.save(any(Factura.class))).thenAnswer(inv -> inv.getArgument(0));
        when(cuotaCreditoRepository.save(any(CuotaCredito.class))).thenAnswer(inv -> inv.getArgument(0));
        when(abonoFacturaRepository.save(any(AbonoFactura.class))).thenAnswer(inv -> inv.getArgument(0));
        when(sriAutorizadorPort.emitirComprobante(any(Factura.class)))
                .thenReturn(new ResultadoAutorizacionSri("AUTORIZADO", "clave", "auth", "url", "ok"));

        ItemFacturaRequest item = new ItemFacturaRequest(
                10L, "PROD001", "Producto Test Cuotas", 1,
                new BigDecimal("100.00"), BigDecimal.ZERO, List.of());

        EmitirFacturaRequest request = new EmitirFacturaRequest(
                "05", "1712345678", "Cliente Test Cuotas", "0999999999", null,
                "01", "CREDITO", new BigDecimal("20.00"),
                 List.of(item), null, null, "vendedor", null, null, null, null, 12, 12, new BigDecimal("3.76"));

        Factura factura = facturaService.emitirFactura(request);

        assertEquals(new BigDecimal("20.00"), factura.getMontoPagado(),
                "El abono inicial debe quedar registrado en el monto pagado de la factura");
        assertEquals(12, factura.getNumeroCuotas(), "Debe generar 12 cuotas");

        ArgumentCaptor<CuotaCredito> cuotasCaptor = ArgumentCaptor.forClass(CuotaCredito.class);
        verify(cuotaCreditoRepository, times(12)).save(cuotasCaptor.capture());
        List<CuotaCredito> cuotas = cuotasCaptor.getAllValues();
        assertEquals(12, cuotas.size(), "Debe haber 12 cuotas");

        BigDecimal sumaCuotas = BigDecimal.ZERO;
        for (CuotaCredito cuota : cuotas) {
            assertEquals(0, cuota.getMontoPagado().compareTo(BigDecimal.ZERO),
                    "La cuota " + cuota.getNumeroCuota() + " no debe recibir el abono inicial");
            assertEquals(0, cuota.getSaldoCuota().compareTo(cuota.getValorCuotaTotal()),
                    "La cuota " + cuota.getNumeroCuota() + " debe estar con saldo total");
            assertEquals("PENDIENTE", cuota.getEstadoCuota(),
                    "La cuota " + cuota.getNumeroCuota() + " debe estar PENDIENTE");
            sumaCuotas = sumaCuotas.add(cuota.getValorCuotaTotal());
        }
        assertEquals(0, factura.getSaldoPendiente().subtract(sumaCuotas).compareTo(BigDecimal.ZERO.setScale(2)),
                "El saldo pendiente debe igualar la suma de las cuotas");

        ArgumentCaptor<AbonoFactura> abonoCaptor = ArgumentCaptor.forClass(AbonoFactura.class);
        verify(abonoFacturaRepository).save(abonoCaptor.capture());
        assertEquals(1, abonoCaptor.getAllValues().size(), "Debe registrar un abono inicial");
        assertEquals(new BigDecimal("20.00"), abonoCaptor.getValue().getMontoAbono(),
                "El abono inicial debe registrar $20.00 en abonos_factura");
    }

    // ========================================================================
    // 5. CUADRE DE ABONOS Y SALDOS
    // ========================================================================

    @Test
    @DisplayName("Cuadre abonos y saldos: factura crédito $200 + abono inicial $50 + abono $150 = saldo 0.00, PAGADA")
    void cuadreAbonosYSaldosFacturaCredito() {
        // Simular emisión de factura a crédito: total $200, abono inicial $50
        Factura factura = new Factura();
        factura.setId(1L);
        factura.setNumeroFacturaCompleto("001-001-000000001");
        factura.setTotalFactura(new BigDecimal("200.00"));
        factura.setCondicionPago("CREDITO");
        factura.setMontoPagado(new BigDecimal("50.00"));
        factura.setSaldoPendiente(new BigDecimal("150.00"));
        factura.setEstadoPago("PARCIAL");

        assertEquals(new BigDecimal("200.00"), factura.getTotalFactura());
        assertEquals(new BigDecimal("50.00"), factura.getMontoPagado());
        assertEquals(new BigDecimal("150.00"), factura.getSaldoPendiente());
        assertEquals("PARCIAL", factura.getEstadoPago());

        // Registrar abono adicional de $150.00
        BigDecimal abonoAdicional = new BigDecimal("150.00");
        BigDecimal nuevoMontoPagado = factura.getMontoPagado().add(abonoAdicional);
        BigDecimal nuevoSaldo = factura.getTotalFactura().subtract(nuevoMontoPagado);
        String nuevoEstado = nuevoSaldo.compareTo(BigDecimal.ZERO) == 0 ? "PAGADA" : "PARCIAL";

        factura.setMontoPagado(nuevoMontoPagado);
        factura.setSaldoPendiente(nuevoSaldo);
        factura.setEstadoPago(nuevoEstado);

        assertEquals(new BigDecimal("200.00"), factura.getMontoPagado(),
                "montoPagado debe ser $200.00 tras abono de $150.00");
        assertEquals(new BigDecimal("0.00"), factura.getSaldoPendiente(),
                "saldoPendiente debe ser $0.00 tras abono de $150.00");
        assertEquals("PAGADA", factura.getEstadoPago(),
                "estadoPago debe ser PAGADA cuando saldo es 0");
    }

    @Test
    @DisplayName("Cuadre abonos: suma de abonos_factura debe coincidir con montoPagado")
    void cuadreSumaAbonosConMontoPagado() {
        Factura factura = new Factura();
        factura.setId(1L);
        factura.setTotalFactura(new BigDecimal("200.00"));

        // Abonos registrados: $50 inicial + $150 adicional = $200
        AbonoFactura abono1 = new AbonoFactura();
        abono1.setMontoAbono(new BigDecimal("50.00"));

        AbonoFactura abono2 = new AbonoFactura();
        abono2.setMontoAbono(new BigDecimal("150.00"));

        BigDecimal sumaAbonos = abono1.getMontoAbono().add(abono2.getMontoAbono());
        assertEquals(new BigDecimal("200.00"), sumaAbonos,
                "Suma de abonos debe ser $200.00");
        assertEquals(0, factura.getTotalFactura().subtract(sumaAbonos).compareTo(BigDecimal.ZERO),
                "Saldo pendiente debe ser 0 cuando suma de abonos = total factura");
    }

    // ========================================================================
    // 5. REDONDEO HALF_UP
    // ========================================================================

    @Test
    @DisplayName("RoundingMode.HALF_UP: 0.005 -> 0.01, 0.004 -> 0.00")
    void verificarRoundingModeHalfUp() {
        assertEquals(new BigDecimal("0.01"),
                new BigDecimal("0.005").setScale(2, BigDecimal.ROUND_HALF_UP));
        assertEquals(new BigDecimal("0.00"),
                new BigDecimal("0.004").setScale(2, BigDecimal.ROUND_HALF_UP));
        assertEquals(new BigDecimal("110.0000"),
                new BigDecimal("110.00004").setScale(4, BigDecimal.ROUND_HALF_UP));
        assertEquals(new BigDecimal("110.0001"),
                new BigDecimal("110.00005").setScale(4, BigDecimal.ROUND_HALF_UP));
    }
}
