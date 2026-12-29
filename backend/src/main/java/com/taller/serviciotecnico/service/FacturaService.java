package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.facturacion.EmitirFacturaRequest;
import com.taller.serviciotecnico.facturacion.FacturaDetalleResponse;
import com.taller.serviciotecnico.facturacion.FacturaResponse;
import com.taller.serviciotecnico.facturacion.ItemFacturaRequest;
import com.taller.serviciotecnico.facturacion.ResultadoAutorizacionSri;
import com.taller.serviciotecnico.facturacion.SriAutorizadorPort;
import com.taller.serviciotecnico.kardex.KardexService;
import com.taller.serviciotecnico.contabilidad.ContabilidadService;
import com.taller.serviciotecnico.contabilidad.ContabilidadService;
import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.CuotaCredito;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.FacturaDetalle;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.kardex.KardexService;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CuotaCreditoRepository;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.service.CarteraService;
import com.taller.serviciotecnico.util.CalculadoraErpUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class FacturaService {

	private static final BigDecimal IVA_15 = new BigDecimal("0.15");
	private static final BigDecimal LIMITE_CONSUMIDOR_FINAL = new BigDecimal("50.00");

	private static final java.util.Map<String, String> FORMA_PAGO_SRI_NORMALIZADO;

	static {
		FORMA_PAGO_SRI_NORMALIZADO = new java.util.HashMap<>();
		FORMA_PAGO_SRI_NORMALIZADO.put("01", "01");
		FORMA_PAGO_SRI_NORMALIZADO.put("EFECTIVO", "01");
		FORMA_PAGO_SRI_NORMALIZADO.put("Efectivo", "01");
		FORMA_PAGO_SRI_NORMALIZADO.put("20", "20");
		FORMA_PAGO_SRI_NORMALIZADO.put("TRANSFERENCIA", "20");
		FORMA_PAGO_SRI_NORMALIZADO.put("Transferencia / Otros", "20");
		FORMA_PAGO_SRI_NORMALIZADO.put("16", "16");
		FORMA_PAGO_SRI_NORMALIZADO.put("TARJETA DE DÉBITO", "16");
		FORMA_PAGO_SRI_NORMALIZADO.put("Tarjeta de Débito", "16");
		FORMA_PAGO_SRI_NORMALIZADO.put("19", "19");
		FORMA_PAGO_SRI_NORMALIZADO.put("TARJETA DE CRÉDITO", "19");
		FORMA_PAGO_SRI_NORMALIZADO.put("Tarjeta de Crédito", "19");
		FORMA_PAGO_SRI_NORMALIZADO.put("20credito", "20");
		FORMA_PAGO_SRI_NORMALIZADO.put("CREDITO", "20");
		FORMA_PAGO_SRI_NORMALIZADO.put("Crédito Directo", "20");
	}

	private static String normalizarFormaPagoSri(String valor) {
		if (valor == null || valor.isBlank()) return "01";
		String clave = valor.trim().toUpperCase();
		return FORMA_PAGO_SRI_NORMALIZADO.getOrDefault(clave, "01");
	}

	private final FacturaRepository facturaRepository;
	private final ClienteRepository clienteRepository;
	private final RepuestoRepository repuestoRepository;
	private final ProductoSerieRepository productoSerieRepository;
	private final ProformaRepository proformaRepository;
	private final OrdenServicioRepository ordenServicioRepository;
	private final SriAutorizadorPort sriAutorizadorPort;
	private final KardexService kardexService;
	private final AbonoFacturaRepository abonoFacturaRepository;
	private final CuotaCreditoRepository cuotaCreditoRepository;
	private final ContabilidadService contabilidadService;

	public FacturaService(FacturaRepository facturaRepository, ClienteRepository clienteRepository,
			RepuestoRepository repuestoRepository, ProductoSerieRepository productoSerieRepository,
			ProformaRepository proformaRepository, OrdenServicioRepository ordenServicioRepository,
			SriAutorizadorPort sriAutorizadorPort, KardexService kardexService,
			AbonoFacturaRepository abonoFacturaRepository, CuotaCreditoRepository cuotaCreditoRepository,
			ContabilidadService contabilidadService) {
		this.facturaRepository = facturaRepository;
		this.clienteRepository = clienteRepository;
		this.repuestoRepository = repuestoRepository;
		this.productoSerieRepository = productoSerieRepository;
		this.proformaRepository = proformaRepository;
		this.ordenServicioRepository = ordenServicioRepository;
		this.sriAutorizadorPort = sriAutorizadorPort;
		this.kardexService = kardexService;
		this.abonoFacturaRepository = abonoFacturaRepository;
		this.cuotaCreditoRepository = cuotaCreditoRepository;
		this.contabilidadService = contabilidadService;
	}

	@Transactional(rollbackFor = Exception.class)
	public Factura emitirFactura(EmitirFacturaRequest request) {
		if (request.items() == null || request.items().isEmpty()) {
			throw new IllegalArgumentException("La factura debe tener al menos un item.");
		}

		Cliente cliente = resolverCliente(request);
		if (cliente.getEsConsumidorFinal() != null && cliente.getEsConsumidorFinal()) {
			if ("CREDITO".equals(request.condicionPago())) {
				throw new IllegalArgumentException("No se permite venta a Crédito para Consumidor Final.");
			}
			BigDecimal totalProyectado = calcularTotal(request.items());
			if (totalProyectado.compareTo(LIMITE_CONSUMIDOR_FINAL) > 0) {
				throw new IllegalArgumentException("Por normativa del SRI, las ventas a Consumidor Final no pueden superar los $50.00. "
						+ "Por favor registre los datos del cliente (Cédula o RUC).");
			}
		}

		String establecimiento = "001";
		String puntoEmision = "001";
		long ultimo = 0;
		for (String s : facturaRepository.findSecuenciales(establecimiento, puntoEmision)) {
			try { ultimo = Math.max(ultimo, Long.parseLong(s.trim())); } catch (NumberFormatException ignored) { }
		}
		String secuencial = String.format("%09d", ultimo + 1);
		String numeroCompleto = establecimiento + "-" + puntoEmision + "-" + secuencial;

		Factura factura = new Factura();
		factura.setEstablecimiento(establecimiento);
		factura.setPuntoEmision(puntoEmision);
		factura.setSecuencial(secuencial);
		factura.setNumeroFacturaCompleto(numeroCompleto);
		factura.setFechaEmision(LocalDateTime.now());
		factura.setCliente(cliente);
		factura.setFormaPagoSri(normalizarFormaPagoSri(request.formaPagoSri()));
		factura.setOrdenServicioId(request.ordenServicioId());
		factura.setProformaId(request.proformaId());
		factura.setUsuarioEmisor(request.usuarioEmisor());
		factura.setObservaciones(request.observaciones());
		factura.setNumeroComprobanteTransferencia(request.numeroComprobanteTransferencia());
		factura.setBancoOrigenTransferencia(request.bancoOrigenTransferencia());
		factura.setMontoTransferencia(request.montoTransferencia());

		BigDecimal subtotal15 = BigDecimal.ZERO;
		BigDecimal subtotal0 = BigDecimal.ZERO;
		BigDecimal totalDescuento = BigDecimal.ZERO;
		BigDecimal valorIva15 = BigDecimal.ZERO;
		BigDecimal totalFactura = BigDecimal.ZERO;

		boolean conProforma = request.proformaId() != null;
		boolean conOrden = request.ordenServicioId() != null;

		if (conProforma) {
			Proforma proforma = proformaRepository.findById(request.proformaId())
					.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada: " + request.proformaId()));
			if (proforma.getEstado() != EstadoProforma.APROBADA) {
				throw new IllegalArgumentException("La proforma " + proforma.getNumero()
						+ " no está aprobada (estado: " + proforma.getEstado() + "). Apruebe la proforma antes de facturar.");
			}
		}

		for (ItemFacturaRequest item : request.items()) {
			Repuesto repuesto = repuestoRepository.findByIdForUpdate(item.productoId())
					.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado: " + item.productoId()));

			Integer cantidad = item.cantidad() != null && item.cantidad() > 0 ? item.cantidad() : 1;
			BigDecimal precioUnitario = item.precioUnitarioSinIva() != null ? item.precioUnitarioSinIva() : BigDecimal.ZERO;
			BigDecimal descuento = item.descuentoUsd() != null ? item.descuentoUsd() : BigDecimal.ZERO;

			List<String> series = item.seriesImeis() != null ? new ArrayList<>(item.seriesImeis()) : new ArrayList<>();

			FacturaDetalle detalle = new FacturaDetalle();
			detalle.setProductoId(repuesto.getId());
			detalle.setCodigoProducto(repuesto.getCodigo());
			String descripcion = item.descripcion();
			if (descripcion == null || descripcion.isBlank()) descripcion = repuesto.getNombre();
			if (descripcion == null || descripcion.isBlank()) descripcion = repuesto.getDescripcion();
			detalle.setDescripcion(descripcion);
			detalle.setCantidad(cantidad);
			detalle.setPrecioUnitarioSinIva(precioUnitario.setScale(4, RoundingMode.HALF_UP));
			detalle.setDescuentoUsd(descuento.setScale(4, RoundingMode.HALF_UP));

			BigDecimal subtotalLinea = precioUnitario.multiply(BigDecimal.valueOf(cantidad)).subtract(descuento);
			if (subtotalLinea.compareTo(BigDecimal.ZERO) < 0) subtotalLinea = BigDecimal.ZERO;
			detalle.setSubtotalSinIva(subtotalLinea.setScale(4, RoundingMode.HALF_UP));
			detalle.setValorIva(subtotalLinea.multiply(IVA_15).setScale(4, RoundingMode.HALF_UP));
			detalle.setTotalLinea(subtotalLinea.add(detalle.getValorIva()).setScale(4, RoundingMode.HALF_UP));

			if (repuesto.isRequiereSerie()) {
				List<ProductoSerie> seriesEncontradas = new ArrayList<>();
				for (String nro : series) {
					productoSerieRepository.findByNumeroSerieAndProductoIdAndEstado(nro.trim(), repuesto.getId(), EstadoProductoSerie.DISPONIBLE)
							.ifPresent(seriesEncontradas::add);
				}
				boolean yaDescontado = conProforma && !series.isEmpty()
						&& seriesEncontradas.isEmpty()
						&& productoSerieRepository.findByNumeroSerieIn(series, repuesto.getId()).stream()
						.anyMatch(s -> s.getEstado() == EstadoProductoSerie.USADO_EN_ORDEN || s.getEstado() == EstadoProductoSerie.GARANTIA);

				if (yaDescontado) {
					int stockAnteriorYa = repuesto.getStock() != null ? repuesto.getStock() : 0;
					for (String nro : series) {
						productoSerieRepository.findByNumeroSerieAndProductoId(nro.trim(), repuesto.getId())
								.ifPresent(s -> {
									s.setEstado(EstadoProductoSerie.VENDIDO);
									s.setFechaSalida(LocalDateTime.now());
									productoSerieRepository.save(s);
								});
					}
					kardexService.registrarMovimiento(repuesto, "SALIDA_VENTA_POS", numeroCompleto, series.size(),
							stockAnteriorYa, stockAnteriorYa, repuesto.getCostoPromedio(),
							String.join(", ", series), factura.getUsuarioEmisor(),
							"Venta POS (stock ya reservado por proforma aprobada)");
					// sin descuento doble de stock
				} else {
					for (String nro : series) {
						productoSerieRepository.findByNumeroSerieAndProductoIdAndEstado(nro.trim(), repuesto.getId(), EstadoProductoSerie.DISPONIBLE)
								.ifPresent(s -> {
									s.setEstado(EstadoProductoSerie.VENDIDO);
									s.setFechaSalida(LocalDateTime.now());
									productoSerieRepository.save(s);
								});
						productoSerieRepository.findByNumeroSerieAndProductoId(nro.trim(), repuesto.getId())
								.orElseThrow(() -> new IllegalArgumentException("El IMEI/serie " + nro + " no está disponible para " + repuesto.getNombre() + "."));
					}
					int stockAnteriorSerie = repuesto.getStock() != null ? repuesto.getStock() : 0;
					descontarStock(repuesto, cantidad);
					kardexService.registrarMovimiento(repuesto, "SALIDA_VENTA_POS", numeroCompleto, cantidad, stockAnteriorSerie, repuesto.getStock(), repuesto.getCostoPromedio(), String.join(", ", series), factura.getUsuarioEmisor(), "Venta POS");
				}
				detalle.setSeriesImeisVendidos(String.join(", ", series));
			} else {
				if (!conProforma) {
					int stockAnteriorNoSerie = repuesto.getStock() != null ? repuesto.getStock() : 0;
					descontarStock(repuesto, cantidad);
					kardexService.registrarMovimiento(repuesto, "SALIDA_VENTA_POS", numeroCompleto, cantidad, stockAnteriorNoSerie, repuesto.getStock(), repuesto.getCostoPromedio(), null, factura.getUsuarioEmisor(), "Venta POS");
				}
			}

			factura.addDetalle(detalle);
			subtotal15 = subtotal15.add(subtotalLinea);
			totalDescuento = totalDescuento.add(descuento);
			if (!repuesto.isRequiereSerie()) {
				// los repuestos sin serie siempre llevan IVA 15%
			}
		}

		valorIva15 = subtotal15.multiply(IVA_15);
		BigDecimal baseTotal = subtotal15.add(valorIva15).subtract(totalDescuento);

		BigDecimal subtotal15Final = subtotal15.setScale(2, RoundingMode.HALF_UP);
		BigDecimal valorIva15Final = valorIva15.setScale(2, RoundingMode.HALF_UP);
		BigDecimal totalDescuentoFinal = totalDescuento.setScale(2, RoundingMode.HALF_UP);
		BigDecimal subtotal0Final = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
		BigDecimal totalFinal = baseTotal.setScale(2, RoundingMode.HALF_UP);

		factura.setSubtotal15(subtotal15Final);
		factura.setSubtotal0(subtotal0Final);
		factura.setTotalDescuento(totalDescuentoFinal);
		factura.setValorIva15(valorIva15Final);
		factura.setTotalFactura(totalFinal);

		if ("CREDITO".equals(request.condicionPago())) {
			factura.setCondicionPago("CREDITO");
			Integer plazo = request.plazoMeses() != null ? request.plazoMeses() : 3;
			factura.setPlazoMeses(plazo);
			factura.setDiasCredito(plazo * 30);
			factura.setFechaVencimiento(java.time.LocalDate.now().plusDays(factura.getDiasCredito()));
			BigDecimal abono = request.abonoInicial() != null ? request.abonoInicial() : BigDecimal.ZERO;
			if (abono.compareTo(factura.getTotalFactura()) > 0) {
				throw new IllegalArgumentException("El abono inicial no puede exceder el total de la factura");
			}

			Integer numCuotas = request.numeroCuotas() != null && request.numeroCuotas() > 0 ? request.numeroCuotas() : 1;
			BigDecimal pctInteres = request.porcentajeInteres() != null ? request.porcentajeInteres() : CarteraService.INTERES_CREDITO_DEFAULT;
			factura.setNumeroCuotas(numCuotas);
			factura.setPorcentajeInteres(pctInteres);

			// Amortización Francesa (cuota fija, Excel PAGO) tasa mensual i = pctInteres/100
			factura.setMontoPagado(abono);
			CarteraService.PlanAmortizacion plan = CarteraService.calcularAmortizacion(factura);

			factura.setValorCuotaMensual(plan.cuotaMensual);
			BigDecimal interes = plan.valorInteresTotal.setScale(2, RoundingMode.HALF_UP);
			BigDecimal totalConInteres = abono.add(plan.totalConInteres).setScale(2, RoundingMode.HALF_UP);
			subtotal0Final = totalConInteres.subtract(subtotal15Final).subtract(valorIva15Final);
			factura.setSubtotal0(subtotal0Final);
			factura.setValorInteresTotal(interes);
			factura.setTotalFactura(totalConInteres);
			factura.setTotalConInteres(totalConInteres);
			factura.setMontoConIntereses(totalConInteres);
			factura.setSaldoPendiente(plan.totalConInteres.setScale(2, RoundingMode.HALF_UP));
			factura.setEstadoPago(abono.compareTo(BigDecimal.ZERO) <= 0 ? "PENDIENTE"
					: (abono.compareTo(totalConInteres) >= 0 ? "PAGADA" : "PARCIAL"));

			facturaRepository.save(factura);
			for (CuotaCredito cuota : plan.cuotas) {
				cuotaCreditoRepository.save(cuota);
			}

			if (abono.compareTo(BigDecimal.ZERO) > 0) {
				AbonoFactura abonoFactura = new AbonoFactura();
				abonoFactura.setFactura(factura);
				abonoFactura.setFechaAbono(java.time.LocalDateTime.now());
				abonoFactura.setMontoAbono(abono);
				abonoFactura.setFormaPagoSri(factura.getFormaPagoSri());
				abonoFactura.setNumeroComprobante("ABONO INICIAL");
				abonoFactura.setUsuarioRegistro(factura.getUsuarioEmisor());
				abonoFactura.setObservacion("Abono inicial factura crédito");
				abonoFacturaRepository.save(abonoFactura);
			}
		} else {
			factura.setCondicionPago("CONTADO");
			factura.setMontoPagado(factura.getTotalFactura());
			factura.setSaldoPendiente(BigDecimal.ZERO);
			factura.setEstadoPago("PAGADA");
		}

		if (request.proformaId() != null) {
			Optional<Proforma> proformaOpt = proformaRepository.findById(request.proformaId());
			if (proformaOpt.isPresent()) {
				proformaOpt.get().setEstado(EstadoProforma.FACTURADA);
				proformaRepository.save(proformaOpt.get());
			}
		}
		if (request.ordenServicioId() != null) {
			ordenServicioRepository.findById(request.ordenServicioId()).ifPresent(orden -> {
				orden.setEstado(EstadoOrden.ENTREGADA);
				ordenServicioRepository.save(orden);
			});
		}

		ResultadoAutorizacionSri resultado = sriAutorizadorPort.emitirComprobante(factura);
		factura.setEstadoFactura(resultado.estadoFactura());
		factura.setClaveAccesoSri(resultado.claveAccesoSri());
		factura.setNumeroAutorizacionSri(resultado.numeroAutorizacionSri());
		factura.setXmlAutorizadoUrl(resultado.xmlAutorizadoUrl());

		Factura guardada = facturaRepository.save(factura);
		try { contabilidadService.contabilizarFactura(guardada.getId()); } catch (Exception ignored) { }
		return guardada;
	}

	private BigDecimal calcularTotal(java.util.List<ItemFacturaRequest> items) {
		BigDecimal total = BigDecimal.ZERO;
		for (ItemFacturaRequest item : items) {
			Integer cantidad = item.cantidad() != null && item.cantidad() > 0 ? item.cantidad() : 1;
			BigDecimal precio = item.precioUnitarioSinIva() != null ? item.precioUnitarioSinIva() : BigDecimal.ZERO;
			BigDecimal desc = item.descuentoUsd() != null ? item.descuentoUsd() : BigDecimal.ZERO;
			BigDecimal linea = precio.multiply(BigDecimal.valueOf(cantidad)).subtract(desc);
			if (linea.compareTo(BigDecimal.ZERO) < 0) linea = BigDecimal.ZERO;
			total = total.add(linea).add(linea.multiply(IVA_15));
		}
		return total;
	}

	private Cliente resolverCliente(EmitirFacturaRequest request) {
		String numeroIdentificacion = request.numeroIdentificacion();
		if (numeroIdentificacion == null || numeroIdentificacion.isBlank()) {
			throw new IllegalArgumentException("Debe indicar la identificación del cliente (Cédula/RUC o '9999999999999' para Consumidor Final).");
		}
		Optional<Cliente> existente = clienteRepository.findByNumeroIdentificacion(numeroIdentificacion);
		if (existente.isPresent()) return existente.get();

		Cliente cliente = new Cliente();
		cliente.setTipoIdentificacion(request.tipoIdentificacion() != null && !request.tipoIdentificacion().isBlank()
				? request.tipoIdentificacion() : "07");
		cliente.setNumeroIdentificacion(numeroIdentificacion);
		cliente.setNombre(request.nombreCliente() != null ? request.nombreCliente() : "CONSUMIDOR FINAL");
		cliente.setTelefono(request.telefono());
		cliente.setEmail(request.email());
		cliente.setEsConsumidorFinal("9999999999999".equals(numeroIdentificacion));
		return clienteRepository.save(cliente);
	}

	private void descontarStock(Repuesto repuesto, Integer cantidad) {
		int stockActual = repuesto.getStock() != null ? repuesto.getStock() : 0;
		if (stockActual < cantidad) {
			throw new IllegalArgumentException("Stock insuficiente para " + repuesto.getNombre()
					+ ". Disponible: " + stockActual + ", solicitado: " + cantidad + ".");
		}
		repuesto.setStock(stockActual - cantidad);
		repuestoRepository.save(repuesto);
	}

	@Transactional
	public void anularFactura(Long facturaId) {
		Factura factura = facturaRepository.findById(facturaId)
				.orElseThrow(() -> new IllegalArgumentException("Factura no encontrada: " + facturaId));
		if ("ANULADA".equals(factura.getEstadoFactura())) {
			throw new IllegalStateException("La factura ya está anulada.");
		}
		for (FacturaDetalle detalle : factura.getDetalles()) {
			if (detalle.getProductoId() != null) {
				repuestoRepository.findById(detalle.getProductoId()).ifPresent(repuesto -> {
					int stockAnterior = repuesto.getStock() != null ? repuesto.getStock() : 0;
					repuesto.setStock(stockAnterior + detalle.getCantidad());
					repuestoRepository.save(repuesto);
					kardexService.registrarMovimiento(repuesto, "ANULACION_VENTA", factura.getNumeroFacturaCompleto(), detalle.getCantidad(), stockAnterior, repuesto.getStock(), repuesto.getCostoPromedio(), detalle.getSeriesImeisVendidos(), factura.getUsuarioEmisor(), "Anulación venta");
				});
			}
			if (detalle.getSeriesImeisVendidos() != null) {
				for (String nro : detalle.getSeriesImeisVendidos().split(",")) {
					String nroTrim = nro.trim();
					if (nroTrim.isEmpty()) continue;
					productoSerieRepository.findByNumeroSerie(nroTrim).ifPresent(serie -> {
						if (serie.getEstado() == EstadoProductoSerie.VENDIDO || serie.getEstado() == EstadoProductoSerie.USADO_EN_ORDEN) {
							serie.setEstado(EstadoProductoSerie.DISPONIBLE);
							serie.setFechaSalida(null);
							productoSerieRepository.save(serie);
						}
					});
				}
			}
		}
		factura.setEstadoFactura("ANULADA");
		facturaRepository.save(factura);
	}

	@Transactional(readOnly = true)
	public java.util.List<FacturaResponse> listar() {
		return facturaRepository.findAll().stream().map(this::toResponse).toList();
	}

	@Transactional(readOnly = true)
	public FacturaResponse obtener(Long facturaId) {
		return facturaRepository.findById(facturaId).map(this::toResponse)
				.orElseThrow(() -> new IllegalArgumentException("Factura no encontrada: " + facturaId));
	}

	public FacturaResponse toResponse(Factura factura) {
		List<FacturaDetalleResponse> detalles = factura.getDetalles().stream().map(d -> new FacturaDetalleResponse(
				d.getId(), d.getProductoId(), d.getCodigoProducto(), d.getDescripcion(), d.getCantidad(),
				d.getPrecioUnitarioSinIva(), d.getDescuentoUsd(), d.getSubtotalSinIva(), d.getValorIva(),
				d.getTotalLinea(), d.getSeriesImeisVendidos())).toList();
		return new FacturaResponse(
				factura.getId(), factura.getNumeroFacturaCompleto(), factura.getEstablecimiento(),
				factura.getPuntoEmision(), factura.getSecuencial(),
				factura.getCliente() != null ? factura.getCliente().getNombre() : "",
				factura.getCliente() != null ? factura.getCliente().getNumeroIdentificacion() : "",
				factura.getFormaPagoSri(), factura.getNumeroComprobanteTransferencia(), factura.getBancoOrigenTransferencia(),
				factura.getMontoTransferencia(),
				factura.getSubtotal15(), factura.getSubtotal0(),
				factura.getTotalDescuento(), factura.getValorIva15(), factura.getTotalFactura(),
				factura.getCondicionPago(), factura.getSaldoPendiente(), factura.getEstadoPago(),
				factura.getTotalConInteres(), factura.getValorCuotaMensual(), factura.getNumeroCuotas(), factura.getPorcentajeInteres(),
				factura.getEstadoFactura(), factura.getOrdenServicioId(), factura.getProformaId(), detalles);
	}
}
