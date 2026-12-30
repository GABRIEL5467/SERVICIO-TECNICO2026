package com.taller.serviciotecnico.ventas.notascredito.service;

import com.taller.serviciotecnico.configuracion.EmpresaConfig;
import com.taller.serviciotecnico.configuracion.EmpresaConfigService;
import com.taller.serviciotecnico.contabilidad.ContabilidadService;
import com.taller.serviciotecnico.contabilidad.PeriodoContableService;
import com.taller.serviciotecnico.kardex.KardexService;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.CuotaCredito;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.ventas.notascredito.model.NotaCredito;
import com.taller.serviciotecnico.ventas.notascredito.model.NotaCreditoItem;
import com.taller.serviciotecnico.ventas.notascredito.repository.NotaCreditoItemRepository;
import com.taller.serviciotecnico.ventas.notascredito.repository.NotaCreditoRepository;
import com.taller.serviciotecnico.repository.CuotaCreditoRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import jakarta.validation.Valid;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class NotaCreditoService {

    private static final BigDecimal IVA_15 = new BigDecimal("0.15");

    private final NotaCreditoRepository notaCreditoRepository;
    private final NotaCreditoItemRepository notaCreditoItemRepository;
    private final FacturaRepository facturaRepository;
    private final RepuestoRepository repuestoRepository;
    private final ProductoSerieRepository productoSerieRepository;
    private final KardexService kardexService;
    private final CuotaCreditoRepository cuotaCreditoRepository;
    private final ContabilidadService contabilidadService;
    private final PeriodoContableService periodoService;
    private final EmpresaConfigService empresaConfigService;

    public NotaCreditoService(NotaCreditoRepository notaCreditoRepository,
                              NotaCreditoItemRepository notaCreditoItemRepository,
                              FacturaRepository facturaRepository,
                              RepuestoRepository repuestoRepository,
                              ProductoSerieRepository productoSerieRepository,
                              KardexService kardexService,
                              CuotaCreditoRepository cuotaCreditoRepository,
                              ContabilidadService contabilidadService,
                              PeriodoContableService periodoService,
                              EmpresaConfigService empresaConfigService) {
        this.notaCreditoRepository = notaCreditoRepository;
        this.notaCreditoItemRepository = notaCreditoItemRepository;
        this.facturaRepository = facturaRepository;
        this.repuestoRepository = repuestoRepository;
        this.productoSerieRepository = productoSerieRepository;
        this.kardexService = kardexService;
        this.cuotaCreditoRepository = cuotaCreditoRepository;
        this.contabilidadService = contabilidadService;
        this.periodoService = periodoService;
        this.empresaConfigService = empresaConfigService;
    }

    // ---------- DTO de entrada ----------

    public static class ItemRequest {
        public Long productoId;
        public String codigoProducto;
        public String descripcion;
        public Integer cantidad;
        public BigDecimal precioUnitario;
        public BigDecimal tarifaIva;
        public BigDecimal subtotal;
        public String seriesImeisDevueltos;
    }

    public static class EmitirRequest {
        public Long facturaId;
        public String motivo;
        public Boolean reingresaInventario;
        public String usuarioEmision;
        public LocalDateTime fechaEmision;
        public BigDecimal subtotal15;
        public BigDecimal subtotal0;
        public BigDecimal valorIva15;
        public BigDecimal total;
        public List<ItemRequest> items = new ArrayList<>();
    }

    // ---------- Emitir ----------

    @Transactional(rollbackFor = Exception.class)
    public NotaCredito emitir(EmitirRequest req) {
        if (req.facturaId == null) {
            throw new IllegalArgumentException("Debe indicar la factura original a modificar.");
        }
        if (req.motivo == null || req.motivo.isBlank()) {
            throw new IllegalArgumentException("El motivo de la nota de crédito es obligatorio.");
        }
        if (req.items == null || req.items.isEmpty()) {
            throw new IllegalArgumentException("La nota de crédito debe tener al menos un ítem.");
        }

        LocalDateTime fecha = req.fechaEmision != null ? req.fechaEmision : LocalDateTime.now();
        periodoService.validarFechaEnPeriodoAbierto(fecha);

        Factura factura = facturaRepository.findById(req.facturaId)
                .orElseThrow(() -> new IllegalArgumentException("Factura no encontrada: " + req.facturaId));
        if ("ANULADA".equals(factura.getEstadoFactura())) {
            throw new IllegalStateException("La factura " + factura.getNumeroFacturaCompleto() + " ya está anulada.");
        }

        BigDecimal subtotal15 = nz(req.subtotal15);
        BigDecimal subtotal0 = nz(req.subtotal0);
        BigDecimal valorIva15 = nz(req.valorIva15);
        BigDecimal total = nz(req.total);

        BigDecimal totalCalculado = req.items.stream()
                .map(i -> nz(i.subtotal))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.compareTo(BigDecimal.ZERO) <= 0) {
            total = totalCalculado;
        }
        if (valorIva15.compareTo(BigDecimal.ZERO) <= 0 && subtotal15.compareTo(BigDecimal.ZERO) > 0) {
            valorIva15 = subtotal15.multiply(IVA_15).setScale(2, RoundingMode.HALF_UP);
        }
        if (subtotal15.compareTo(BigDecimal.ZERO) <= 0 && totalCalculado.compareTo(BigDecimal.ZERO) > 0) {
            subtotal15 = totalCalculado;
        }
        total = subtotal15.add(subtotal0).add(valorIva15);

        // Validar que no exceda el saldo disponible de la factura original
        BigDecimal disponible;
        if ("CREDITO".equals(factura.getCondicionPago())) {
            disponible = nz(factura.getSaldoPendiente());
        } else {
            disponible = nz(factura.getTotalFactura());
        }
        if (total.compareTo(disponible) > 0) {
            throw new IllegalArgumentException("El total de la nota de crédito ($" + total + ") excede el saldo disponible de la factura "
                    + factura.getNumeroFacturaCompleto() + " ($" + disponible + ").");
        }

        // Generar secuencial y número completo
        EmpresaConfig emp = empresaConfigService.get();
        String establecimiento = emp.getEstablecimiento() != null ? emp.getEstablecimiento() : "001";
        String puntoEmision = emp.getPuntoEmision() != null ? emp.getPuntoEmision() : "001";
        long ultimo = 0;
        for (String s : notaCreditoRepository.findSecuenciales(establecimiento, puntoEmision)) {
            try { ultimo = Math.max(ultimo, Long.parseLong(s.trim())); } catch (NumberFormatException ignored) { }
        }
        String secuencial = String.format("%09d", ultimo + 1);
        String numeroCompleto = establecimiento + "-" + puntoEmision + "-" + secuencial;

        // Clave de acceso SRI (codDoc = 04), 49 dígitos
        String claveAcceso = generarClaveAcceso(emp, fecha, establecimiento, puntoEmision, secuencial);

        NotaCredito nc = new NotaCredito();
        nc.setNumeroNotaCredito(numeroCompleto);
        nc.setEstablecimiento(establecimiento);
        nc.setPuntoEmision(puntoEmision);
        nc.setSecuencial(secuencial);
        nc.setClaveAccesoSri(claveAcceso);
        nc.setFechaEmision(fecha);
        nc.setFacturaModificada(factura);
        nc.setMotivo(req.motivo);
        nc.setSubtotal15(subtotal15);
        nc.setSubtotal0(subtotal0);
        nc.setValorIva15(valorIva15);
        nc.setTotal(total);
        nc.setReingresaInventario(req.reingresaInventario != null && req.reingresaInventario);
        nc.setEstado("AUTORIZADA");
        nc.setUsuarioEmision(req.usuarioEmision != null ? req.usuarioEmision : "Sistema");

        for (ItemRequest ir : req.items) {
            NotaCreditoItem item = new NotaCreditoItem();
            item.setProductoId(ir.productoId);
            item.setCodigoProducto(ir.codigoProducto);
            item.setDescripcion(ir.descripcion != null ? ir.descripcion : "-");
            item.setCantidad(ir.cantidad != null ? ir.cantidad : 1);
            item.setPrecioUnitario(ir.precioUnitario != null ? ir.precioUnitario : BigDecimal.ZERO);
            item.setTarifaIva(ir.tarifaIva != null ? ir.tarifaIva : new BigDecimal("15.00"));
            item.setSubtotal(ir.subtotal != null ? ir.subtotal : BigDecimal.ZERO);
            item.setSeriesImeisDevueltos(ir.seriesImeisDevueltos);
            nc.addItem(item);
        }

        NotaCredito guardada = notaCreditoRepository.save(nc);

        // 1. Reingreso a bodega / Kardex / series IMEI
        if (guardada.getReingresaInventario()) {
            reintegrarInventario(guardada);
        }

        // 2. Ajuste en cartera (rebajar saldo pendiente de cuotas)
        ajustarCartera(factura, guardada.getTotal(), guardada.getUsuarioEmision());

        // 3. Contabilización automática (partida doble)
        BigDecimal montoInventario = nc.getItems().stream()
                .filter(it -> it.getProductoId() != null)
                .map(NotaCreditoItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        contabilidadService.contabilizarNotaCredito(
                nc.getSubtotal15(), nc.getValorIva15(), nc.getTotal(),
                factura.getCondicionPago(), nc.getReingresaInventario(), montoInventario,
                nc.getFechaEmision(),
                "Nota de Crédito " + nc.getNumeroFormateado() + " - " + nc.getMotivo(),
                nc.getUsuarioEmision());
        return guardada;
    }

    private void reintegrarInventario(NotaCredito nc) {
        Factura f = nc.getFacturaModificada();
        for (NotaCreditoItem item : nc.getItems()) {
            if (item.getProductoId() == null) continue;
            Repuesto repuesto = repuestoRepository.findById(item.getProductoId())
                    .orElseThrow(() -> new IllegalStateException("Producto no encontrado: " + item.getProductoId()));
            int stockAnterior = repuesto.getStock() != null ? repuesto.getStock() : 0;
            repuesto.setStock(stockAnterior + item.getCantidad());
            repuestoRepository.save(repuesto);

            List<String> seriesDevueltas = new ArrayList<>();
            if (item.getSeriesImeisDevueltos() != null && !item.getSeriesImeisDevueltos().isBlank()) {
                for (String s : item.getSeriesImeisDevueltos().split(",")) {
                    String nro = s.trim();
                    if (nro.isEmpty()) continue;
                    productoSerieRepository.findByNumeroSerieAndProductoId(nro, repuesto.getId()).ifPresent(serie -> {
                        if (serie.getEstado() == EstadoProductoSerie.VENDIDO) {
                            serie.setEstado(EstadoProductoSerie.DISPONIBLE);
                            serie.setFechaSalida(null);
                            productoSerieRepository.save(serie);
                        }
                        seriesDevueltas.add(nro);
                    });
                }
            }
            int stockNuevo = repuesto.getStock() != null ? repuesto.getStock() : 0;
            kardexService.registrarMovimiento(
                    repuesto, "ENTRADA_NOTA_CREDITO", nc.getNumeroFormateado(),
                    item.getCantidad(), stockAnterior, stockNuevo,
                    repuesto.getCostoPromedio(),
                    String.join(", ", seriesDevueltas),
                    nc.getUsuarioEmision(),
                    "Reingreso por Nota de Crédito " + nc.getNumeroFormateado()
                            + " (factura " + f.getNumeroFacturaCompleto() + ")");
        }
    }

    private void ajustarCartera(Factura factura, BigDecimal montoNC, String usuario) {
        if (!"CREDITO".equals(factura.getCondicionPago())) return;
        BigDecimal restante = montoNC;
        if (restante.compareTo(BigDecimal.ZERO) <= 0) return;

        List<CuotaCredito> cuotas = cuotaCreditoRepository
                .findByFacturaIdOrderByNumeroCuotaAsc(factura.getId());
        for (CuotaCredito c : cuotas) {
            if (restante.compareTo(BigDecimal.ZERO) <= 0) break;
            BigDecimal saldo = nz(c.getSaldoCuota());
            if (saldo.compareTo(BigDecimal.ZERO) <= 0) continue;
            BigDecimal abono = restante.compareTo(saldo) < 0 ? restante : saldo;
            c.setMontoPagado(nz(c.getMontoPagado()).add(abono));
            c.setSaldoCuota(saldo.subtract(abono));
            if (c.getSaldoCuota().compareTo(BigDecimal.ZERO) <= 0) {
                c.setEstadoCuota("PAGADA");
            } else {
                c.setEstadoCuota("PARCIAL");
            }
            cuotaCreditoRepository.save(c);
            restante = restante.subtract(abono);
        }

        factura.setMontoPagado(nz(factura.getMontoPagado()).add(montoNC.subtract(restante)));
        BigDecimal saldoPendiente = nz(factura.getSaldoPendiente()).subtract(montoNC.subtract(restante));
        if (saldoPendiente.compareTo(BigDecimal.ZERO) <= 0) {
            saldoPendiente = BigDecimal.ZERO;
            factura.setEstadoPago("PAGADA");
        } else {
            factura.setEstadoPago("PARCIAL");
        }
        factura.setSaldoPendiente(saldoPendiente);
        facturaRepository.save(factura);
    }

    // ---------- Clave de acceso SRI (codDoc 04, 49 dígitos) ----------

    private String generarClaveAcceso(EmpresaConfig emp, LocalDateTime fecha,
                                      String establecimiento, String puntoEmision, String secuencial) {
        String fechaStr = fecha.format(DateTimeFormatter.ofPattern("ddMMyyyy"));
        String ruc = (emp.getRuc() == null ? "" : emp.getRuc()).replaceAll("\\D", "");
        while (ruc.length() < 13) ruc = "0" + ruc;
        if (ruc.length() > 13) ruc = ruc.substring(0, 13);
        String ambiente = emp.getAmbienteSri() != null ? emp.getAmbienteSri() : "2";
        if (!ambiente.equals("1") && !ambiente.equals("2")) ambiente = "2";
        String est = pad(establecimiento, 3);
        String pto = pad(puntoEmision, 3);
        String sec = pad(secuencial, 9);
        String codNumerico = "00000001";
        String tipoEmision = "1";
        String sinDv = fechaStr + "04" + ruc + ambiente + est + pto + sec + codNumerico + tipoEmision;
        int dv = calcularDigitoVerificador(sinDv);
        return sinDv + dv;
    }

    private String pad(String s, int len) {
        if (s == null) s = "";
        while (s.length() < len) s = "0" + s;
        if (s.length() > len) s = s.substring(0, len);
        return s;
    }

    private int calcularDigitoVerificador(String claveSinDv) {
        int[] factores = {2, 3, 4, 5, 6, 7};
        int suma = 0;
        for (int i = 0; i < claveSinDv.length(); i++) {
            int digito = Character.getNumericValue(claveSinDv.charAt(claveSinDv.length() - 1 - i));
            suma += digito * factores[i % 6];
        }
        int mod = suma % 11;
        if (mod == 0) return 0;
        if (mod == 1) return 1;
        return 11 - mod;
    }

    // ---------- Listado ----------

    public List<Map<String, Object>> listar(String buscar, LocalDateTime desde, LocalDateTime hasta) {
        List<NotaCredito> lista;
        if (desde != null && hasta != null) {
            lista = notaCreditoRepository.findByFechaEmisionBetween(desde, hasta);
        } else {
            lista = notaCreditoRepository.findAll();
        }
        if (buscar != null && !buscar.isBlank()) {
            String b = buscar.toLowerCase();
            lista = lista.stream().filter(nc ->
                    (nc.getNumeroFormateado() != null && nc.getNumeroFormateado().toLowerCase().contains(b))
                            || (nc.getClaveAccesoSri() != null && nc.getClaveAccesoSri().contains(b))
                            || (nc.getMotivo() != null && nc.getMotivo().toLowerCase().contains(b))
                            || (nc.getFacturaModificada() != null
                                    && nc.getFacturaModificada().getNumeroFacturaCompleto() != null
                                    && nc.getFacturaModificada().getNumeroFacturaCompleto().toLowerCase().contains(b))
                            || (nc.getFacturaModificada() != null
                                    && nc.getFacturaModificada().getCliente() != null
                                    && nc.getFacturaModificada().getCliente().getNombre() != null
                                    && nc.getFacturaModificada().getCliente().getNombre().toLowerCase().contains(b))
                            || (nc.getFacturaModificada() != null
                                    && nc.getFacturaModificada().getCliente() != null
                                    && nc.getFacturaModificada().getCliente().getNumeroIdentificacion() != null
                                    && nc.getFacturaModificada().getCliente().getNumeroIdentificacion().contains(b))
            ).collect(Collectors.toList());
        }
        return lista.stream().map(this::toMap).collect(Collectors.toList());
    }

    public Map<String, Object> obtener(Long id) {
        NotaCredito nc = notaCreditoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Nota de crédito no encontrada: " + id));
        return toMap(nc);
    }

    public void anular(Long id, String usuario) {
        NotaCredito nc = notaCreditoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Nota de crédito no encontrada: " + id));
        if ("ANULADA".equals(nc.getEstado())) {
            throw new IllegalStateException("La nota de crédito ya está anulada.");
        }
        periodoService.validarFechaEnPeriodoAbierto(nc.getFechaEmision());
        nc.setEstado("ANULADA");
        notaCreditoRepository.save(nc);
    }

    // ---------- Mapeo ----------

    private Map<String, Object> toMap(NotaCredito nc) {
        Factura f = nc.getFacturaModificada();
        Cliente c = f != null ? f.getCliente() : null;
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", nc.getId());
        m.put("numeroNotaCredito", nc.getNumeroFormateado());
        m.put("numero_nota_credito", nc.getNumeroFormateado());
        m.put("claveAccesoSri", nc.getClaveAccesoSri());
        m.put("fechaEmision", nc.getFechaEmision() != null ? nc.getFechaEmision().toString() : null);
        m.put("facturaId", f != null ? f.getId() : null);
        m.put("facturaModificada", f != null ? f.getNumeroFacturaCompleto() : "-");
        m.put("cliente", c != null ? c.getNombre() : "-");
        m.put("identificacion", c != null ? c.getNumeroIdentificacion() : "-");
        m.put("motivo", nc.getMotivo());
        m.put("subtotal15", nc.getSubtotal15());
        m.put("subtotal0", nc.getSubtotal0());
        m.put("valorIva15", nc.getValorIva15());
        m.put("total", nc.getTotal());
        m.put("reingresaInventario", nc.getReingresaInventario());
        m.put("estado", nc.getEstado());
        m.put("usuarioEmision", nc.getUsuarioEmision());
        m.put("numeroAutorizacionSri", nc.getNumeroAutorizacionSri());
        List<Map<String, Object>> items = nc.getItems().stream().map(it -> {
            Map<String, Object> im = new LinkedHashMap<>();
            im.put("id", it.getId());
            im.put("productoId", it.getProductoId());
            im.put("codigoProducto", it.getCodigoProducto());
            im.put("descripcion", it.getDescripcion());
            im.put("cantidad", it.getCantidad());
            im.put("precioUnitario", it.getPrecioUnitario());
            im.put("tarifaIva", it.getTarifaIva());
            im.put("subtotal", it.getSubtotal());
            im.put("valorIva", it.getValorIva());
            im.put("seriesImeisDevueltos", it.getSeriesImeisDevueltos());
            return im;
        }).collect(Collectors.toList());
        m.put("items", items);
        return m;
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }
}
