package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.OrdenRepuestoItemRequest;
import com.taller.serviciotecnico.dto.ProformaDetalleRequest;
import com.taller.serviciotecnico.dto.ProformaDetalleResponse;
import com.taller.serviciotecnico.dto.ProformaRequest;
import com.taller.serviciotecnico.dto.ProformaResponse;
import com.taller.serviciotecnico.dto.AprobarProformaConSeriesRequest;
import com.taller.serviciotecnico.dto.AsignacionSerieItemDto;
import com.taller.serviciotecnico.dto.ProductoSerieResponse;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.model.TipoDetalleProforma;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.kardex.KardexService;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import com.taller.serviciotecnico.service.EmailService;
import com.taller.serviciotecnico.service.PdfService;
import com.taller.serviciotecnico.service.RepuestoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ProformaService {

	private final ProformaRepository proformaRepository;
	private final OrdenServicioRepository ordenRepository;
	private final RepuestoRepository repuestoRepository;
	private final ProductoSerieRepository productoSerieRepository;
	private final UsuarioRepository usuarioRepository;
	private final RepuestoService repuestoService;
	private final PdfService pdfService;
	private final EmailService emailService;
	private final KardexService kardexService;

	public ProformaService(ProformaRepository proformaRepository,
						   OrdenServicioRepository ordenRepository,
						   RepuestoRepository repuestoRepository,
						   ProductoSerieRepository productoSerieRepository,
						   UsuarioRepository usuarioRepository,
						   RepuestoService repuestoService,
						   PdfService pdfService,
						   EmailService emailService,
						   KardexService kardexService) {
		this.proformaRepository = proformaRepository;
		this.ordenRepository = ordenRepository;
		this.repuestoRepository = repuestoRepository;
		this.productoSerieRepository = productoSerieRepository;
		this.usuarioRepository = usuarioRepository;
		this.repuestoService = repuestoService;
		this.pdfService = pdfService;
		this.emailService = emailService;
		this.kardexService = kardexService;
	}

	public List<ProformaResponse> listarTodas() {
		return proformaRepository.findAll().stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public List<ProformaResponse> listarPorOrden(Long ordenId) {
		return proformaRepository.findByOrdenId(ordenId).stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public ProformaResponse buscarPorId(Long id) {
		Proforma proforma = proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
		return toResponse(proforma);
	}

	public Proforma buscarPorIdInternal(Long id) {
		return proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
	}

	public Proforma buscarPorIdConOrden(Long id) {
		return proformaRepository.findByIdFetchOrden(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
	}

	@Transactional
	public ProformaResponse crear(ProformaRequest request, String emailUsuario) {
		OrdenServicio orden = ordenRepository.findById(request.getOrdenId())
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));

		Proforma proforma = new Proforma(orden, request.getValidezDias());
		if (request.getIvaPorcentaje() != null) {
			proforma.setIvaPorcentaje(request.getIvaPorcentaje());
		}
		proforma.setObservaciones(request.getObservaciones() != null ? request.getObservaciones() : null);

		Double subtotal = 0.0;
		for (ProformaDetalleRequest det : request.getDetalles()) {
			TipoDetalleProforma tipo = TipoDetalleProforma.valueOf(det.getTipo());
			Repuesto repuesto = null;
			if (det.getRepuestoId() != null) {
				repuesto = repuestoRepository.findById(det.getRepuestoId())
						.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
			}
			ProformaDetalle detalle = new ProformaDetalle(
					proforma, tipo, det.getDescripcion(), det.getCantidad(), det.getPrecioUnitario(),
					det.getMargenRealPorcentaje(), det.getPrecioVentaSinIva(), det.getPrecioVentaConIva(),
					det.getUtilidadUsd(), det.getRecargoCostoPorcentaje(), repuesto);
			proforma.getDetalles().add(detalle);
			subtotal += detalle.getSubtotal();
		}
		proforma.setSubtotal(subtotal);
		proforma.calcularTotales();
		proforma = proformaRepository.save(proforma);

		try {
			if (proforma.getOrden() != null && proforma.getOrden().getClienteEmail() != null && !proforma.getOrden().getClienteEmail().isBlank()) {
				byte[] pdf = pdfService.generarProforma(proforma);
				emailService.enviarProformaOrden(proforma, pdf);
			}
		} catch (Exception e) {
			System.err.println("No se pudo enviar la proforma por email: " + e.getMessage());
		}

		return toResponse(proforma);
	}

	@Transactional
	public ProformaResponse aprobar(Long id, String emailUsuario) {
		Proforma proforma = proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));

		if (proforma.getEstado() != EstadoProforma.BORRADOR && proforma.getEstado() != EstadoProforma.ENVIADA && proforma.getEstado() != EstadoProforma.RECHAZADA) {
			throw new IllegalArgumentException("Solo se pueden aprobar proformas en estado BORRADOR, ENVIADA o RECHAZADA");
		}

		boolean contieneSeries = proforma.getDetalles().stream()
				.anyMatch(d -> d.getTipo() == TipoDetalleProforma.REPUESTO
						&& d.getRepuesto() != null
						&& d.getRepuesto().isRequiereSerie());
		if (contieneSeries) {
			throw new IllegalArgumentException("Esta proforma contiene repuestos con número de serie. Use la aprobación con asignación de series.");
		}

		Usuario aprobadoPor = usuarioRepository.findByEmail(emailUsuario)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

		proforma.setEstado(EstadoProforma.APROBADA);
		proforma.setFechaAprobacion(LocalDateTime.now());
		proforma.setAprobadoPor(aprobadoPor);
		proforma = proformaRepository.save(proforma);

		OrdenServicio orden = proforma.getOrden();

		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() == TipoDetalleProforma.REPUESTO && detalle.getRepuesto() != null) {
				Repuesto repuesto = detalle.getRepuesto();
				int stockAnterior = repuesto.getStock() != null ? repuesto.getStock() : 0;
				repuestoService.descontarStock(detalle.getRepuesto().getId(), detalle.getCantidad());
				Repuesto repuestoActualizado = repuestoRepository.findById(repuesto.getId()).orElse(repuesto);
				kardexService.registrarMovimiento(repuestoActualizado, "SALIDA_PROFORMA_ORDEN", proforma.getNumero(), detalle.getCantidad(), stockAnterior, repuestoActualizado.getStock(), repuestoActualizado.getCostoPromedio(), null, emailUsuario, "Aprobación proforma");

				OrdenRepuestoItemRequest item = new OrdenRepuestoItemRequest();
				item.setRepuestoId(detalle.getRepuesto().getId());
				item.setCantidad(detalle.getCantidad());
				item.setPrecioUnitario(detalle.getPrecioUnitario());

				OrdenRepuesto ordenRepuesto = new OrdenRepuesto();
				ordenRepuesto.setOrden(orden);
				ordenRepuesto.setRepuesto(detalle.getRepuesto());
				ordenRepuesto.setCantidad(detalle.getCantidad());
				ordenRepuesto.setPrecioUnitario(detalle.getPrecioUnitario());
				orden.getOrdenRepuestos().add(ordenRepuesto);
			}
		}

		if (orden.getEstado() == EstadoOrden.INGRESADA) {
			orden.setEstado(EstadoOrden.EN_PROCESO);
		}
		orden.setFechaActualizacion(LocalDateTime.now());
		ordenRepository.save(orden);

		return toResponse(proforma);
	}

	@Transactional
	public ProformaResponse aprobarConSeries(Long id, AprobarProformaConSeriesRequest request, String emailUsuario) {
		Proforma proforma = proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));

		if (proforma.getEstado() != EstadoProforma.BORRADOR
				&& proforma.getEstado() != EstadoProforma.ENVIADA
				&& proforma.getEstado() != EstadoProforma.RECHAZADA) {
			throw new IllegalArgumentException("Solo se pueden aprobar proformas en estado BORRADOR, ENVIADA o RECHAZADA");
		}

		if (request.getProformaId() != null && !request.getProformaId().equals(id)) {
			throw new IllegalArgumentException("La proforma del request no coincide con la proforma indicada");
		}

		Map<Long, ProformaDetalle> detallesPorId = new LinkedHashMap<>();
		for (ProformaDetalle detalle : proforma.getDetalles()) {
			detallesPorId.put(detalle.getId(), detalle);
		}

		Set<Long> itemsConSeries = new HashSet<>();
		for (AsignacionSerieItemDto asignacion : request.getAsignaciones()) {
			if (asignacion.getSerieIds() == null || asignacion.getSerieIds().isEmpty()) {
				throw new IllegalArgumentException("Debe seleccionar al menos un número de serie");
			}

			ProformaDetalle detalle = detallesPorId.get(asignacion.getProformaItemId());
			if (detalle == null) {
				throw new IllegalArgumentException("El detalle de proforma no existe");
			}
			if (detalle.getTipo() != TipoDetalleProforma.REPUESTO || detalle.getRepuesto() == null) {
				throw new IllegalArgumentException("El detalle indicado no es un repuesto");
			}
			if (!detalle.getRepuesto().getId().equals(asignacion.getProductoId())) {
				throw new IllegalArgumentException("El número de serie no corresponde al repuesto del detalle");
			}
			if (!detalle.getRepuesto().isRequiereSerie()) {
				throw new IllegalArgumentException("El repuesto no requiere número de serie");
			}
			if (!itemsConSeries.add(detalle.getId())) {
				throw new IllegalArgumentException("El detalle " + detalle.getId() + " fue asignado más de una vez");
			}
			if (asignacion.getSerieIds().size() != detalle.getCantidad()) {
				throw new IllegalArgumentException("La cantidad de series asignadas al detalle " + detalle.getId()
						+ " debe ser igual a la cantidad del detalle");
			}

			Repuesto repuesto = repuestoRepository.findByIdForUpdate(detalle.getRepuesto().getId())
					.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));

			List<ProductoSerie> series = new ArrayList<>();
			Set<Long> vistos = new HashSet<>();
			for (Long serieId : asignacion.getSerieIds()) {
				if (serieId == null || !vistos.add(serieId)) {
					throw new IllegalArgumentException("Hay un número de serie repetido en la asignación");
				}
				ProductoSerie serie = productoSerieRepository.findByIdForUpdate(serieId)
						.orElseThrow(() -> new IllegalArgumentException("El número de serie no existe"));
				if (serie.getProducto() == null || !serie.getProducto().getId().equals(repuesto.getId())) {
					throw new IllegalArgumentException("El número de serie " + serie.getNumeroSerie() + " no corresponde al repuesto");
				}
				if (serie.getEstado() != EstadoProductoSerie.DISPONIBLE) {
					throw new IllegalArgumentException("El número de serie " + serie.getNumeroSerie() + " no está disponible");
				}
				if (serie.getProformaDetalle() != null || serie.getOrdenServicio() != null) {
					throw new IllegalArgumentException("El número de serie " + serie.getNumeroSerie() + " ya está asignado a una proforma");
				}
				series.add(serie);
			}

			detalle.getSeriesAsignadas().clear();
			detalle.getSeriesAsignadas().addAll(series);
			for (ProductoSerie serie : series) {
				serie.setEstado(EstadoProductoSerie.USADO_EN_ORDEN);
				serie.setProformaDetalle(detalle);
				serie.setOrdenServicio(proforma.getOrden());
				serie.setFechaSalida(LocalDateTime.now());
			}

			int stockAnteriorSerie = repuesto.getStock() != null ? repuesto.getStock() : 0;
			int cantidadSeries = asignacion.getSerieIds().size();
			repuesto.setStock(stockAnteriorSerie - cantidadSeries);
			repuestoRepository.save(repuesto);
			kardexService.registrarMovimiento(repuesto, "SALIDA_PROFORMA_ORDEN", proforma.getNumero(), cantidadSeries, stockAnteriorSerie, repuesto.getStock(), repuesto.getCostoPromedio(), null, emailUsuario, "Aprobación proforma con series");
		}

		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() == TipoDetalleProforma.REPUESTO
					&& detalle.getRepuesto() != null
					&& detalle.getRepuesto().isRequiereSerie()
					&& (!itemsConSeries.contains(detalle.getId()) || detalle.getSeriesAsignadas().size() != detalle.getCantidad())) {
				throw new IllegalArgumentException("Faltan números de serie para el repuesto " + detalle.getRepuesto().getNombre());
			}
		}

		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() != TipoDetalleProforma.REPUESTO || detalle.getRepuesto() == null) {
				continue;
			}
			if (detalle.getRepuesto().isRequiereSerie()) {
				asegurarOrdenRepuesto(proforma.getOrden(), detalle.getRepuesto(), detalle.getCantidad(), detalle.getPrecioUnitario());
				continue;
			}

			Repuesto repuesto = repuestoRepository.findByIdForUpdate(detalle.getRepuesto().getId())
					.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado"));
			if (repuesto.getStock() == null || repuesto.getStock() < detalle.getCantidad()) {
				throw new IllegalArgumentException("Stock insuficiente para el repuesto: " + repuesto.getNombre());
			}
			int stockAnteriorNoSerie = repuesto.getStock() != null ? repuesto.getStock() : 0;
			repuesto.setStock(repuesto.getStock() - detalle.getCantidad());
			repuestoRepository.save(repuesto);
			kardexService.registrarMovimiento(repuesto, "SALIDA_PROFORMA_ORDEN", proforma.getNumero(), detalle.getCantidad(), stockAnteriorNoSerie, repuesto.getStock(), repuesto.getCostoPromedio(), null, emailUsuario, "Aprobación proforma con series");
			asegurarOrdenRepuesto(proforma.getOrden(), detalle.getRepuesto(), detalle.getCantidad(), detalle.getPrecioUnitario());
		}

		Usuario aprobadoPor = usuarioRepository.findByEmail(emailUsuario)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

		proforma.setEstado(EstadoProforma.APROBADA);
		proforma.setFechaAprobacion(LocalDateTime.now());
		proforma.setAprobadoPor(aprobadoPor);
		proformaRepository.save(proforma);

		OrdenServicio orden = proforma.getOrden();
		if (orden.getEstado() == EstadoOrden.INGRESADA) {
			orden.setEstado(EstadoOrden.EN_PROCESO);
		}
		orden.setFechaActualizacion(LocalDateTime.now());
		ordenRepository.save(orden);

		return toResponse(proforma);
	}

	@Transactional
	public Proforma aprobarProformaPublica(Long ordenId, Long proformaId, String identificacion) {
		Proforma proforma = proformaRepository.findById(proformaId)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
		OrdenServicio orden = proforma.getOrden();
		if (orden == null || !orden.getId().equals(ordenId)) {
			throw new IllegalArgumentException("La proforma no pertenece a la orden indicada");
		}
		if (!normalizarIdentificacion(identificacion).equals(normalizarIdentificacion(orden.getClienteCedula()))) {
			throw new IllegalArgumentException("La identificacion no coincide con la orden");
		}
		if (proforma.getEstado() != EstadoProforma.BORRADOR
				&& proforma.getEstado() != EstadoProforma.ENVIADA) {
			throw new IllegalArgumentException("La proforma ya no está pendiente de aprobación");
		}

		proforma.setEstado(EstadoProforma.APROBADA);
		proforma.setFechaAprobacion(LocalDateTime.now());
		proformaRepository.save(proforma);

		LocalDateTime ahora = LocalDateTime.now();
		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() != TipoDetalleProforma.REPUESTO || detalle.getRepuesto() == null) continue;
			Repuesto repuesto = detalle.getRepuesto();
			if (repuesto.isRequiereSerie()) {
				List<ProductoSerie> disponibles = productoSerieRepository
						.findByProductoIdAndEstadoOrderByFechaIngresoAsc(repuesto.getId(), EstadoProductoSerie.DISPONIBLE);
				int cantidad = detalle.getCantidad() != null ? detalle.getCantidad() : 0;
				if (disponibles.size() < cantidad) {
					throw new IllegalArgumentException("No hay suficientes números de serie disponibles para " + repuesto.getNombre());
				}
				List<ProductoSerie> asignadas = new ArrayList<>();
				for (int i = 0; i < cantidad; i++) {
					ProductoSerie serie = disponibles.get(i);
					serie.setEstado(EstadoProductoSerie.USADO_EN_ORDEN);
					serie.setProformaDetalle(detalle);
					serie.setOrdenServicio(orden);
					serie.setFechaSalida(ahora);
					productoSerieRepository.save(serie);
					asignadas.add(serie);
				}
				detalle.getSeriesAsignadas().clear();
				detalle.getSeriesAsignadas().addAll(asignadas);
				int stockAnterior = repuesto.getStock() != null ? repuesto.getStock() : 0;
				repuesto.setStock(stockAnterior - cantidad);
				repuestoRepository.save(repuesto);
				kardexService.registrarMovimiento(repuesto, "SALIDA_PROFORMA_ORDEN", proforma.getNumero(), cantidad, stockAnterior, repuesto.getStock(), repuesto.getCostoPromedio(), null, "CLIENTE-PORTAL", "Aprobación proforma por cliente");
			} else {
				repuestoService.descontarStock(detalle.getRepuesto().getId(), detalle.getCantidad());
			}
			asegurarOrdenRepuesto(orden, repuesto, detalle.getCantidad(), detalle.getPrecioUnitario());
		}

		if (orden.getEstado() == EstadoOrden.INGRESADA) {
			orden.setEstado(EstadoOrden.EN_PROCESO);
		}
		orden.setFechaActualizacion(LocalDateTime.now());
		ordenRepository.save(orden);
		return proforma;
	}

	private String normalizarIdentificacion(String identificacion) {
		if (identificacion == null) return "";
		return identificacion.replaceAll("[^0-9A-Za-z]", "").toUpperCase();
	}

	private void asegurarOrdenRepuesto(OrdenServicio orden, Repuesto repuesto, Integer cantidad, Double precioUnitario) {
		boolean existe = orden.getOrdenRepuestos().stream()
				.anyMatch(or -> or.getRepuesto() != null && or.getRepuesto().getId().equals(repuesto.getId()));
		if (!existe) {
			orden.getOrdenRepuestos().add(new OrdenRepuesto(orden, repuesto, cantidad, precioUnitario));
		}
	}

	@Transactional
	public ProformaResponse rechazar(Long id, String emailUsuario) {
		Proforma proforma = proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
		proforma.setEstado(EstadoProforma.RECHAZADA);
		proforma = proformaRepository.save(proforma);
		return toResponse(proforma);
	}

	@Transactional
	public void eliminar(Long id) {
		Proforma proforma = proformaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
		proformaRepository.delete(proforma);
	}

	private ProformaDetalleResponse toDetalleResponse(ProformaDetalle d) {
		List<ProductoSerieResponse> series = d.getSeriesAsignadas() == null
				? List.of()
				: d.getSeriesAsignadas().stream()
						.map(s -> new ProductoSerieResponse(
								s.getId(),
								s.getProducto() != null ? s.getProducto().getId() : null,
								s.getProducto() != null ? s.getProducto().getNombre() : null,
								s.getNumeroSerie(),
								s.getEstado() != null ? s.getEstado().name() : null,
								s.getFechaIngreso(),
								s.getFechaSalida(),
								s.getFechaSalida(),
								s.getFechaSalida() != null ? s.getFechaSalida().plusDays(30) : null,
								false,
								null,
								null
						))
						.collect(Collectors.toList());

		ProformaDetalleResponse resp = new ProformaDetalleResponse(
				d.getId(),
				d.getTipo().name(),
				d.getDescripcion(),
				d.getCantidad(),
				d.getPrecioUnitario(),
				d.getSubtotal(),
				d.getRepuesto() != null ? d.getRepuesto().getId() : null,
				d.getRepuesto() != null ? d.getRepuesto().getNombre() : null,
				d.getRepuesto() != null && d.getRepuesto().isRequiereSerie(),
				series
		);
		resp.setMargenRealPorcentaje(d.getMargenRealPorcentaje());
		resp.setPrecioVentaSinIva(d.getPrecioVentaSinIva());
		resp.setPrecioVentaConIva(d.getPrecioVentaConIva());
		resp.setUtilidadUsd(d.getUtilidadUsd());
		resp.setRecargoCostoPorcentaje(d.getRecargoCostoPorcentaje());
		return resp;
	}

	private ProformaResponse toResponse(Proforma proforma) {
		List<ProformaDetalleResponse> detalles = proforma.getDetalles().stream()
				.map(this::toDetalleResponse)
				.collect(Collectors.toList());

		String whatsappLink = null;
		var orden = proforma.getOrden();
		if (orden != null) {
			String telefono = orden.getClienteTelefono();
			if (telefono != null && !telefono.isBlank()) {
				String digitos = telefono.replaceAll("[^0-9]", "");
				if (digitos.startsWith("0")) {
					digitos = "593" + digitos.substring(1);
				} else if (!digitos.startsWith("593") && digitos.length() == 10) {
					digitos = "593" + digitos;
				}
				DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
				String fechaEmision = proforma.getFechaEmision() != null ? proforma.getFechaEmision().format(fmt) : "-";
				StringBuilder detallesTexto = new StringBuilder();
				if (proforma.getDetalles() != null && !proforma.getDetalles().isEmpty()) {
					detallesTexto.append("*Detalles:*\n");
					for (ProformaDetalle d : proforma.getDetalles()) {
						String tipoLabel = d.getTipo() != null
								? (d.getTipo().name().equals("MANO_DE_OBRA") ? "Mano de Obra" : "Repuesto")
								: "-";
						detallesTexto.append("- ")
								.append(d.getDescripcion() != null ? d.getDescripcion() : "-")
								.append(" | ").append(tipoLabel)
								.append(" | Cant: ").append(d.getCantidad() != null ? d.getCantidad() : 0)
								.append(" | P.Unit: $").append(String.format("%.2f", d.getPrecioUnitario() != null ? d.getPrecioUnitario() : 0))
								.append(" | Subtotal: $").append(String.format("%.2f", d.getSubtotal() != null ? d.getSubtotal() : 0))
								.append("\n");
					}
					detallesTexto.append("\n");
				}
				String mensaje = "*Soporte COMSOFT - Proforma / Cotizacion*\n"
						+ "*Numero:* " + proforma.getNumero() + "\n"
						+ "*Cliente:* " + (orden.getCliente() != null ? orden.getCliente() : "-") + "\n"
						+ "*Orden de Servicio:* #" + orden.getId() + "\n"
						+ detallesTexto.toString()
						+ "*Subtotal:* $" + String.format("%.2f", proforma.getSubtotal() != null ? proforma.getSubtotal() : 0) + "\n"
						+ "*IVA (" + (proforma.getIvaPorcentaje() != null ? proforma.getIvaPorcentaje() : 15) + "%):* $" + String.format("%.2f", proforma.getIvaMonto() != null ? proforma.getIvaMonto() : 0) + "\n"
						+ "*TOTAL:* $" + String.format("%.2f", proforma.getTotal() != null ? proforma.getTotal() : 0) + "\n"
						+ "*Validez:* " + proforma.getValidezDias() + " dias\n"
						+ "*Fecha de Emision:* " + fechaEmision + "\n\n"
						+ "Gracias por confiar en Soporte COMSOFT.";
				try {
					whatsappLink = "https://wa.me/" + digitos + "?text=" + URLEncoder.encode(mensaje, StandardCharsets.UTF_8);
				} catch (Exception ignored) {
				}
			}
		}

		return new ProformaResponse(
				proforma.getId(),
				proforma.getNumero(),
				proforma.getOrden() != null ? proforma.getOrden().getId() : null,
				proforma.getEstado().name(),
				proforma.getSubtotal(),
				proforma.getIvaPorcentaje(),
				proforma.getIvaMonto(),
				proforma.getTotal(),
				proforma.getValidezDias(),
				proforma.getFechaEmision(),
				proforma.getFechaValidez(),
				proforma.getFechaAprobacion(),
				proforma.getAprobadoPor() != null ? proforma.getAprobadoPor().getEmail() : null,
				proforma.getObservaciones(),
				detalles,
				whatsappLink
		);
	}
}
