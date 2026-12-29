package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.*;
import com.taller.serviciotecnico.model.*;
import com.taller.serviciotecnico.repository.*;
import com.taller.serviciotecnico.kardex.KardexService;
import com.taller.serviciotecnico.util.CalculadoraErpUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class InventarioService {

    private final RepuestoRepository repuestoRepository;
    private final ProductoSerieRepository productoSerieRepository;
    private final CompraFacturaRepository compraFacturaRepository;
    private final RepuestoService repuestoService;
    private final KardexService kardexService;

    public InventarioService(RepuestoRepository repuestoRepository, ProductoSerieRepository productoSerieRepository, CompraFacturaRepository compraFacturaRepository, RepuestoService repuestoService, KardexService kardexService) {
        this.repuestoRepository = repuestoRepository;
        this.productoSerieRepository = productoSerieRepository;
        this.compraFacturaRepository = compraFacturaRepository;
        this.repuestoService = repuestoService;
        this.kardexService = kardexService;
    }

    private static final BigDecimal BONIFICACION_COSTO = new BigDecimal("0.0100");

    private String normalizar(String s) {
        return s == null ? "" : s.trim().toLowerCase();
    }

    @Transactional
    public IngresoFacturaResponse procesarIngresoFactura(IngresoFacturaRequest request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new IllegalArgumentException("No hay items para procesar");
        }

        List<ItemFacturaExtraido> consolidados = new ArrayList<>();
        for (ItemFacturaExtraido item : request.items()) {
            if ("SERVICIO_FLETE".equals(item.tipoLinea())) {
                consolidados.add(item);
                continue;
            }
            String key = normalizar(item.descripcion()) + "||" + (item.codigoProveedor() != null ? item.codigoProveedor().trim().toLowerCase() : "");
            ItemFacturaExtraido existente = null;
            for (ItemFacturaExtraido c : consolidados) {
                if ("SERVICIO_FLETE".equals(c.tipoLinea())) continue;
                String ckey = normalizar(c.descripcion()) + "||" + (c.codigoProveedor() != null ? c.codigoProveedor().trim().toLowerCase() : "");
                if (ckey.equals(key)) {
                    existente = c;
                    break;
                }
            }
            if (existente != null) {
                int nuevaCantidad = (existente.cantidad() != null ? existente.cantidad() : 0) + (item.cantidad() != null ? item.cantidad() : 0);
                List<String> nuevasSeries = new ArrayList<>(existente.seriesDetectadas() != null ? existente.seriesDetectadas() : new ArrayList<>());
                if (item.seriesDetectadas() != null) nuevasSeries.addAll(item.seriesDetectadas());
                consolidados.remove(existente);
                consolidados.add(new ItemFacturaExtraido(
                        existente.codigoProveedor(),
                        existente.descripcion(),
                        nuevaCantidad,
                        existente.precioUnitarioLista(),
                        existente.descuentoLineaUsd(),
                        existente.subtotalLineaNeto(),
                        existente.costoUnitarioNeto(),
                        existente.tipoLinea(),
                        existente.categoriaMargen(),
                        existente.esBonificacion(),
                        nuevasSeries,
                        existente.precioVentaSinIva(),
                        existente.precioVentaConIva(),
                        existente.margenRealPorcentaje(),
                        existente.utilidadUsd(),
                        existente.recargoCostoPorcentaje(),
                        existente.existeEnInventario(),
                        existente.repuestoIdExistente()
                ));
            } else {
                consolidados.add(item);
            }
        }

        List<String> todasSeriesLote = new ArrayList<>();
        for (ItemFacturaExtraido item : consolidados) {
            if ("SERVICIO_FLETE".equals(item.tipoLinea())) continue;
            if (item.seriesDetectadas() != null) {
                for (String s : item.seriesDetectadas()) {
                    String trimmed = s.trim();
                    if (!trimmed.isEmpty()) {
                        if (todasSeriesLote.contains(trimmed)) {
                            throw new IllegalArgumentException("Numero de serie/IMEI duplicado en el lote: " + trimmed);
                        }
                        todasSeriesLote.add(trimmed);
                    }
                }
            }
        }
        for (String nro : todasSeriesLote) {
            if (productoSerieRepository.existsByNumeroSerie(nro)) {
                throw new IllegalArgumentException("El numero de serie/IMEI ya existe en el inventario: " + nro);
            }
        }

        for (ItemFacturaExtraido item : consolidados) {
            if ("SERVICIO_FLETE".equals(item.tipoLinea())) continue;
            if ("PRODUCTO_SERIALIZADO".equals(item.tipoLinea())) {
                int seriesCount = item.seriesDetectadas() == null ? 0 : (int) item.seriesDetectadas().stream().filter(s -> s != null && !s.trim().isEmpty()).count();
                int cantidad = item.cantidad() != null ? item.cantidad() : 0;
                if (seriesCount != cantidad) {
                    throw new IllegalArgumentException("El producto " + item.descripcion()
                            + " requiere " + cantidad + " series/IMEIs pero tiene " + seriesCount + ". Complete las series antes de confirmar.");
                }
            }
        }

        int productosNuevos = 0;
        int productosActualizados = 0;
        int seriesRegistradas = 0;

        for (ItemFacturaExtraido item : consolidados) {
            if ("SERVICIO_FLETE".equals(item.tipoLinea())) continue;

            List<String> seriesList = new ArrayList<>();
            if (item.seriesDetectadas() != null) {
                for (String s : item.seriesDetectadas()) {
                    if (s != null && !s.trim().isEmpty()) seriesList.add(s.trim());
                }
            }
            boolean tieneSerie = !seriesList.isEmpty();
            boolean esBonificacion = item.esBonificacion();
            BigDecimal costoCompra = esBonificacion ? BONIFICACION_COSTO
                    : (item.costoUnitarioNeto() != null ? item.costoUnitarioNeto() : BigDecimal.ZERO);
            int stockAAgregar = tieneSerie ? seriesList.size() : (item.cantidad() != null ? item.cantidad() : 0);

            String descripcionNorm = normalizar(item.descripcion());

            Repuesto r = null;
            if (item.repuestoIdExistente() != null) {
                r = repuestoRepository.findById(item.repuestoIdExistente()).orElse(null);
            }
            if (r == null && item.codigoProveedor() != null && !item.codigoProveedor().isBlank()) {
                r = repuestoRepository.findByCodigoIgnoreCase(item.codigoProveedor().trim()).orElse(null);
            }
            if (r == null) {
                r = repuestoRepository.findFirstByNombreIgnoreCase(item.descripcion().trim());
            }

            if (r != null) {
                int stockAnterior = r.getStock() != null ? r.getStock() : 0;
                r.setStock(stockAnterior + stockAAgregar);
                r.setCostoUltimaCompra(costoCompra);
                BigDecimal costoPromedioExistente = r.getCostoPromedio() != null ? r.getCostoPromedio() : costoCompra;
                BigDecimal nuevoCostoPromedio = CalculadoraErpUtil.calcularNuevoCostoPromedio(
                        stockAnterior, costoPromedioExistente, stockAAgregar, costoCompra);
                r.setCostoPromedio(nuevoCostoPromedio);
                BigDecimal margen = item.margenRealPorcentaje();
                BigDecimal precioSinIva = esBonificacion ? BigDecimal.ZERO : item.precioVentaSinIva();
                BigDecimal precioConIva = esBonificacion ? BigDecimal.ZERO : item.precioVentaConIva();
                if (margen == null && precioSinIva != null && nuevoCostoPromedio.compareTo(BigDecimal.ZERO) > 0) {
                    margen = CalculadoraErpUtil.calcularMargenRealPorcentaje(nuevoCostoPromedio, precioSinIva);
                }
                if (margen == null) margen = new BigDecimal("25.0000");
                if (precioSinIva == null) precioSinIva = esBonificacion ? BigDecimal.ZERO
                        : CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(nuevoCostoPromedio, margen);
                if (precioConIva == null) precioConIva = esBonificacion ? BigDecimal.ZERO
                        : CalculadoraErpUtil.calcularPrecioConIva15(precioSinIva);
                r.setMargenRealPorcentaje(margen);
                r.setPrecioVentaSinIva(precioSinIva);
                r.setPrecioVentaConIva(precioConIva);
                r.setRecargoCostoPorcentaje(CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(nuevoCostoPromedio, precioSinIva));
                r.setPrecioUnitario(costoCompra.doubleValue());
                r.setProveedor(request.proveedor());
                r.setNumeroFactura(request.numeroFactura());
                r.setDescripcion(item.descripcion());
                if (tieneSerie || esBonificacion) r.setRequiereSerie(true);
                repuestoRepository.save(r);
                if (tieneSerie) {
                    for (String nro : seriesList) {
                        ProductoSerie serie = new ProductoSerie();
                        serie.setProducto(r);
                        serie.setNumeroSerie(nro);
                        serie.setEstado(EstadoProductoSerie.DISPONIBLE);
                        serie.setFechaIngreso(java.time.LocalDateTime.now());
                        productoSerieRepository.save(serie);
                    }
                }
                kardexService.registrarMovimiento(r, "ENTRADA_COMPRA", request.numeroFactura(), stockAAgregar, stockAnterior, r.getStock(), costoCompra, String.join(",", seriesList), "SISTEMA", "Ingreso compra");
                productosActualizados++;
            } else {
                Repuesto nuevo = new Repuesto();
                nuevo.setNombre(item.descripcion());
                nuevo.setCodigo(generarCodigo(item.descripcion()));
                nuevo.setSku(item.codigoProveedor());
                nuevo.setStock(stockAAgregar);
                nuevo.setPrecioUnitario(costoCompra.doubleValue());
                nuevo.setCostoUltimaCompra(costoCompra);
                nuevo.setCostoPromedio(costoCompra);
                BigDecimal margen = item.margenRealPorcentaje();
                BigDecimal precioSinIva = esBonificacion ? BigDecimal.ZERO : item.precioVentaSinIva();
                BigDecimal precioConIva = esBonificacion ? BigDecimal.ZERO : item.precioVentaConIva();
                if (margen == null && precioSinIva != null && costoCompra.compareTo(BigDecimal.ZERO) > 0) {
                    margen = CalculadoraErpUtil.calcularMargenRealPorcentaje(costoCompra, precioSinIva);
                }
                if (margen == null) margen = new BigDecimal("25.0000");
                if (precioSinIva == null) precioSinIva = esBonificacion ? BigDecimal.ZERO
                        : CalculadoraErpUtil.calcularPrecioVentaDesdeMargenReal(costoCompra, margen);
                if (precioConIva == null) precioConIva = esBonificacion ? BigDecimal.ZERO
                        : CalculadoraErpUtil.calcularPrecioConIva15(precioSinIva);
                nuevo.setPrecioVentaSinIva(precioSinIva);
                nuevo.setPrecioVentaConIva(precioConIva);
                nuevo.setMargenRealPorcentaje(margen);
                nuevo.setRecargoCostoPorcentaje(CalculadoraErpUtil.calcularRecargoSobreCostoPorcentaje(costoCompra, precioSinIva));
                nuevo.setDescripcion("Ingreso por factura " + request.numeroFactura());
                nuevo.setProveedor(request.proveedor());
                nuevo.setNumeroFactura(request.numeroFactura());
                if (tieneSerie || esBonificacion) nuevo.setRequiereSerie(true);
                repuestoRepository.save(nuevo);
                if (tieneSerie) {
                    for (String nro : seriesList) {
                        ProductoSerie serie = new ProductoSerie();
                        serie.setProducto(nuevo);
                        serie.setNumeroSerie(nro);
                        serie.setEstado(EstadoProductoSerie.DISPONIBLE);
                        serie.setFechaIngreso(java.time.LocalDateTime.now());
                        productoSerieRepository.save(serie);
                    }
                }
                kardexService.registrarMovimiento(nuevo, "ENTRADA_COMPRA", request.numeroFactura(), stockAAgregar, 0, nuevo.getStock(), costoCompra, String.join(",", seriesList), "SISTEMA", "Ingreso compra");
                productosNuevos++;
            }
            if (tieneSerie) {
                seriesRegistradas += seriesList.size();
            }
        }

		CompraFactura factura = new CompraFactura();
		factura.setProveedor(request.proveedor());
		factura.setNumeroFactura(request.numeroFactura());
		factura.setRucProveedor("RUC-" + System.currentTimeMillis());
		factura.setFechaRegistro(java.time.LocalDateTime.now());
		BigDecimal total = BigDecimal.ZERO;
		int itemsCount = 0;
		for (ItemFacturaExtraido item : consolidados) {
			if ("SERVICIO_FLETE".equals(item.tipoLinea())) continue;
			itemsCount++;
			BigDecimal precio = item.precioVentaConIva() != null ? item.precioVentaConIva() : BigDecimal.ZERO;
			int qty = item.cantidad() != null ? item.cantidad() : 0;
			total = total.add(precio.multiply(BigDecimal.valueOf(qty)));
		}
		factura.setTotalFactura(total.setScale(4, java.math.RoundingMode.HALF_UP));
		factura.setSaldoPendiente(factura.getTotalFactura());
		factura.setCantidadItems(itemsCount);
		compraFacturaRepository.save(factura);

        return new IngresoFacturaResponse(productosNuevos, productosActualizados, seriesRegistradas, "OK");
    }

    public String generarSiguienteCodigoInterno() {
        String prefijo = "STC";
        List<Repuesto> existentes = repuestoRepository.findAll();
        int maxNumero = 0;
        for (Repuesto r : existentes) {
            String c = r.getCodigo();
            if (c != null && c.startsWith(prefijo)) {
                try {
                    int num = Integer.parseInt(c.substring(prefijo.length()));
                    if (num > maxNumero) maxNumero = num;
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return prefijo + String.format("%04d", maxNumero + 1);
    }

    public java.util.List<com.taller.serviciotecnico.dto.ProductoSerieResponse> listarSeriesDisponibles(Long productoId) {
        return productoSerieRepository.findByProductoIdAndEstadoOrderByFechaIngresoAsc(productoId, com.taller.serviciotecnico.model.EstadoProductoSerie.DISPONIBLE)
                .stream().map(this::toResponse).collect(java.util.stream.Collectors.toList());
    }

    @Transactional
    public java.util.List<com.taller.serviciotecnico.dto.ProductoSerieResponse> agregarSeries(Long productoId, java.util.List<String> numerosSerie) {
        Repuesto producto = repuestoRepository.findById(productoId)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado"));
        List<String> numerosValidos = new ArrayList<>();
        if (numerosSerie != null) {
            for (String nro : numerosSerie) {
                if (nro == null) continue;
                String trimmed = nro.trim();
                if (trimmed.isEmpty()) continue;
                if (productoSerieRepository.existsByNumeroSerie(trimmed)) {
                    throw new IllegalArgumentException("El numero de serie ya existe en el inventario: " + trimmed);
                }
                numerosValidos.add(trimmed);
            }
        }
        if (numerosValidos.isEmpty()) {
            throw new IllegalArgumentException("Debe enviar al menos un numero de serie valido");
        }
        producto.setRequiereSerie(true);
        List<ProductoSerie> series = new ArrayList<>();
        for (String nro : numerosValidos) {
            ProductoSerie serie = new ProductoSerie();
            serie.setProducto(producto);
            serie.setNumeroSerie(nro);
            serie.setEstado(EstadoProductoSerie.DISPONIBLE);
            serie.setFechaIngreso(java.time.LocalDateTime.now());
            series.add(serie);
        }
        productoSerieRepository.saveAll(series);
        int stockAnterior = producto.getStock() != null ? producto.getStock() : 0;
        producto.setStock(stockAnterior + series.size());
        repuestoRepository.save(producto);
        return series.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional
    public void procesarIngresoFactura(com.taller.serviciotecnico.dto.IngresoMasivoRequest request) {
        if (request == null || request.itemsConfirmados() == null || request.itemsConfirmados().isEmpty()) {
            throw new IllegalArgumentException("No hay items para procesar");
        }
        IngresoFacturaRequest inner = new IngresoFacturaRequest(
                request.proveedor(), null, request.numeroFactura(), null, null, null, request.itemsConfirmados());
        procesarIngresoFactura(inner);
    }

    public java.util.List<com.taller.serviciotecnico.dto.CompraFacturaResponse> listarFacturasCompra() {
        return compraFacturaRepository.findAll().stream()
                .map(f -> new com.taller.serviciotecnico.dto.CompraFacturaResponse(
                        f.getId(),
                        f.getProveedor(),
                        f.getRucProveedor(),
                        f.getNumeroFactura(),
                        f.getFechaEmision() != null ? f.getFechaEmision() : f.getFechaRegistro(),
                        f.getTotalFactura() != null ? f.getTotalFactura() : BigDecimal.ZERO,
                        f.getCantidadItems(),
                        f.getUsuarioRegistro()))
                .collect(Collectors.toList());
    }

    @Transactional
    public void anularIngresoFactura(Long id) {
        CompraFactura factura = compraFacturaRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Factura de compra no encontrada"));
        List<Repuesto> afectados = repuestoRepository.findByNumeroFactura(factura.getNumeroFactura());
        for (Repuesto r : afectados) {
            List<ProductoSerie> seriesDisponibles = productoSerieRepository.findByProductoIdAndEstadoOrderByFechaIngresoAsc(r.getId(), EstadoProductoSerie.DISPONIBLE);
            int cantidadSeries = seriesDisponibles.size();
            if (cantidadSeries > 0) {
                productoSerieRepository.deleteAll(seriesDisponibles);
                int stock = r.getStock() != null ? r.getStock() : 0;
                int stockAnterior = stock;
                r.setStock(Math.max(0, stock - cantidadSeries));
                repuestoRepository.save(r);
                kardexService.registrarMovimiento(r, "ANULACION_COMPRA", factura.getNumeroFactura(), cantidadSeries, stockAnterior, r.getStock(), r.getCostoPromedio(), null, "SISTEMA", "Anulación compra");
            }
        }
        compraFacturaRepository.delete(factura);
    }

    private String generarCodigo(String nombre) {
        String prefijo = "SOP";
        List<Repuesto> existentes = repuestoRepository.findAll();
        int maxNumero = 0;
        for (Repuesto r : existentes) {
            String c = r.getCodigo();
            if (c != null && c.startsWith(prefijo)) {
                String numStr = c.substring(prefijo.length());
                try {
                    int num = Integer.parseInt(numStr);
                    if (num > maxNumero) maxNumero = num;
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return prefijo + String.format("%04d", maxNumero + 1);
    }

    @Transactional(readOnly = true)
    public ProductoSerieResponse buscarSerieDisponible(String codigo, Long productoId) {
        ProductoSerie serie = productoSerieRepository
                .findByNumeroSerieAndProductoIdAndEstado(codigo.trim(), productoId, EstadoProductoSerie.DISPONIBLE)
                .orElseThrow(() -> new IllegalArgumentException("No hay un numero de serie disponible con ese codigo para este producto"));
        return toResponse(serie);
    }

	@Transactional(readOnly = true)
	public java.util.List<com.taller.serviciotecnico.dto.ProductoSerieResponse> buscarSerieGlobal(String codigo) {
		return productoSerieRepository.findByNumeroSerie(codigo)
				.map(s -> java.util.List.of(toResponse(s)))
				.orElse(java.util.List.of());
	}

	@Transactional(readOnly = true)
    public EscaneoPosResponse escanearTermino(String termino) {
        String t = termino == null ? "" : termino.trim();
        if (t.isEmpty()) {
            return EscaneoPosResponse.noEncontrado("Ingrese un IMEI, serie, código, SKU o nombre para buscar.");
        }
        String compacto = t.replaceAll("\\s+", "");
        boolean conEspacios = !compacto.equals(t);

        ProductoSerie serie = buscarSeriePorCodigo(t, conEspacios, compacto);
        if (serie != null) {
            RepuestoResponse prod = repuestoService.toResponse(serie.getProducto());
            if (serie.getEstado() == EstadoProductoSerie.DISPONIBLE) {
                return EscaneoPosResponse.serieUnica(prod, new EscaneoPosResponse.SerieEscaneada(serie.getId(), serie.getNumeroSerie()));
            }
            return EscaneoPosResponse.serieNoDisponible(prod,
                    "El IMEI/Serie " + serie.getNumeroSerie() + " ya fue vendido o utilizado anteriormente (estado: " + serie.getEstado().name() + ").");
        }

        Repuesto porCodigo = buscarPorCodigo(t, conEspacios, compacto);
        if (porCodigo != null) {
            return EscaneoPosResponse.productoExacto(repuestoService.toResponse(porCodigo));
        }
        List<Repuesto> porSku = buscarPorSku(t, conEspacios, compacto);
        if (porSku.size() == 1) {
            return EscaneoPosResponse.productoExacto(repuestoService.toResponse(porSku.get(0)));
        }
        if (porSku.size() > 1) {
            return EscaneoPosResponse.listaFiltrada(porSku.stream().map(repuestoService::toResponse).collect(Collectors.toList()));
        }

        List<Repuesto> porNombre = repuestoRepository.findByNombreContainingIgnoreCase(t);
        if (porNombre.isEmpty() && conEspacios) {
            porNombre = repuestoRepository.findByNombreContainingIgnoreCase(compacto);
        }
        if (!porNombre.isEmpty()) {
            return EscaneoPosResponse.listaFiltrada(porNombre.stream().map(repuestoService::toResponse).collect(Collectors.toList()));
        }

        return EscaneoPosResponse.noEncontrado("No se encontro un producto para: " + t);
    }

    private ProductoSerie buscarSeriePorCodigo(String t, boolean conEspacios, String compacto) {
        return productoSerieRepository.findByNumeroSerieIgnoreCase(t)
                .orElseGet(() -> conEspacios ? productoSerieRepository.findByNumeroSerieIgnoreCase(compacto).orElse(null) : null);
    }

    private Repuesto buscarPorCodigo(String t, boolean conEspacios, String compacto) {
        return repuestoRepository.findByCodigoIgnoreCase(t)
                .orElseGet(() -> conEspacios ? repuestoRepository.findByCodigoIgnoreCase(compacto).orElse(null) : null);
    }

    private List<Repuesto> buscarPorSku(String t, boolean conEspacios, String compacto) {
        List<Repuesto> r = repuestoRepository.findBySkuIgnoreCase(t);
        if (r.isEmpty() && conEspacios) {
            r = repuestoRepository.findBySkuIgnoreCase(compacto);
        }
        return r;
    }

    private ProductoSerieResponse toResponse(ProductoSerie serie) {
        LocalDateTime fechaSalida = serie.getFechaSalida();
        LocalDateTime garantiaLimite = (fechaSalida != null) ? fechaSalida.plusDays(30) : null;
        boolean enGarantia = (serie.getEstado() == EstadoProductoSerie.VENDIDO) && (garantiaLimite != null) && garantiaLimite.isAfter(LocalDateTime.now());
        String cliente = null;
        String numeroFactura = serie.getNumeroFacturaCompra();
        if (serie.getProformaDetalle() != null && serie.getProformaDetalle().getProforma() != null) {
            Proforma p = serie.getProformaDetalle().getProforma();
            if (p.getOrden() != null) cliente = p.getOrden().getCliente();
            if (p.getNumero() != null) numeroFactura = p.getNumero();
        } else if (serie.getOrdenServicio() != null) {
            cliente = serie.getOrdenServicio().getCliente();
        }
        String productoNombre = serie.getProducto() != null ? serie.getProducto().getNombre() : null;
        return new ProductoSerieResponse(
                serie.getId(),
                serie.getProducto() != null ? serie.getProducto().getId() : null,
                productoNombre,
                serie.getNumeroSerie(),
                serie.getEstado() != null ? serie.getEstado().name() : null,
                serie.getFechaIngreso(),
                fechaSalida,
                fechaSalida,
                garantiaLimite,
                enGarantia,
                cliente,
                numeroFactura
        );
    }
}
