package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.OrdenRepuestoItemRequest;
import com.taller.serviciotecnico.dto.ProformaDetalleRequest;
import com.taller.serviciotecnico.dto.ProformaDetalleResponse;
import com.taller.serviciotecnico.dto.ProformaRequest;
import com.taller.serviciotecnico.dto.ProformaResponse;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.model.TipoDetalleProforma;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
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
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ProformaService {

	private final ProformaRepository proformaRepository;
	private final OrdenServicioRepository ordenRepository;
	private final RepuestoRepository repuestoRepository;
	private final UsuarioRepository usuarioRepository;
	private final RepuestoService repuestoService;
	private final PdfService pdfService;
	private final EmailService emailService;

	public ProformaService(ProformaRepository proformaRepository,
						   OrdenServicioRepository ordenRepository,
						   RepuestoRepository repuestoRepository,
						   UsuarioRepository usuarioRepository,
						   RepuestoService repuestoService,
						   PdfService pdfService,
						   EmailService emailService) {
		this.proformaRepository = proformaRepository;
		this.ordenRepository = ordenRepository;
		this.repuestoRepository = repuestoRepository;
		this.usuarioRepository = usuarioRepository;
		this.repuestoService = repuestoService;
		this.pdfService = pdfService;
		this.emailService = emailService;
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
					proforma, tipo, det.getDescripcion(), det.getCantidad(), det.getPrecioUnitario(), repuesto);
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

		Usuario aprobadoPor = usuarioRepository.findByEmail(emailUsuario)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

		proforma.setEstado(EstadoProforma.APROBADA);
		proforma.setFechaAprobacion(LocalDateTime.now());
		proforma.setAprobadoPor(aprobadoPor);
		proforma = proformaRepository.save(proforma);

		OrdenServicio orden = proforma.getOrden();

		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() == TipoDetalleProforma.REPUESTO && detalle.getRepuesto() != null) {
				repuestoService.descontarStock(detalle.getRepuesto().getId(), detalle.getCantidad());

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

	private ProformaResponse toResponse(Proforma proforma) {
		List<ProformaDetalleResponse> detalles = proforma.getDetalles().stream()
				.map(d -> new ProformaDetalleResponse(
						d.getId(),
						d.getTipo().name(),
						d.getDescripcion(),
						d.getCantidad(),
						d.getPrecioUnitario(),
						d.getSubtotal(),
						d.getRepuesto() != null ? d.getRepuesto().getId() : null,
						d.getRepuesto() != null ? d.getRepuesto().getNombre() : null
				))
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
