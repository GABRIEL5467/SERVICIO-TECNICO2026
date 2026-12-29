package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.ClienteBuscadoResponse;
import com.taller.serviciotecnico.dto.OrdenServicioRequest;
import com.taller.serviciotecnico.dto.OrdenServicioResponse;
import com.taller.serviciotecnico.dto.OrdenRepuestoResponse;
import com.taller.serviciotecnico.dto.OrdenRepuestoItemRequest;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import com.taller.serviciotecnico.service.EmailService;
import com.taller.serviciotecnico.service.PdfService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class OrdenServicioService {

	private final OrdenServicioRepository ordenRepository;
	private final UsuarioRepository usuarioRepository;
	private final RepuestoRepository repuestoRepository;
	private final RepuestoService repuestoService;
	private final EmailService emailService;
	private final PdfService pdfService;
	private final ClienteRepository clienteRepository;

	public OrdenServicioService(OrdenServicioRepository ordenRepository,
								UsuarioRepository usuarioRepository,
								RepuestoRepository repuestoRepository,
								RepuestoService repuestoService,
								EmailService emailService,
								PdfService pdfService,
								ClienteRepository clienteRepository) {
		this.ordenRepository = ordenRepository;
		this.usuarioRepository = usuarioRepository;
		this.repuestoRepository = repuestoRepository;
		this.repuestoService = repuestoService;
		this.emailService = emailService;
		this.pdfService = pdfService;
		this.clienteRepository = clienteRepository;
	}

	public List<OrdenServicioResponse> listarTodas() {
		return ordenRepository.findAllByOrderByFechaCreacionDesc().stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public OrdenServicioResponse buscarPorId(Long id) {
		OrdenServicio orden = ordenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));
		return toResponse(orden);
	}

	public ClienteBuscadoResponse buscarClientePorCedula(String cedula) {
		if (cedula == null || cedula.isBlank()) {
			return new ClienteBuscadoResponse(null, null, null, null, null, false);
		}
		// Primero buscar en órdenes de servicio (datos más recientes de contacto)
		OrdenServicio orden = ordenRepository.findTopByClienteCedulaOrderByFechaCreacionDesc(cedula);
		if (orden != null) {
			return new ClienteBuscadoResponse(
					orden.getCliente(),
					orden.getClienteCedula(),
					orden.getClienteTelefono(),
					orden.getClienteEmail(),
					orden.getClienteDireccion(),
					true
			);
		}
		// Si no hay órdenes, buscar en la tabla de clientes registrados
		com.taller.serviciotecnico.model.Cliente c = clienteRepository.findByNumeroIdentificacion(cedula).orElse(null);
		if (c != null) {
			return new ClienteBuscadoResponse(
					c.getNombre(),
					c.getNumeroIdentificacion(),
					c.getTelefono(),
					c.getEmail(),
					c.getDireccion(),
					true
			);
		}
		return new ClienteBuscadoResponse(null, null, null, null, null, false);
	}

	public OrdenServicio buscarPorIdInternal(Long id) {
		return ordenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));
	}

	@Transactional
	public OrdenServicioResponse crear(OrdenServicioRequest request, String emailUsuario) {
		Usuario usuario = usuarioRepository.findByEmail(emailUsuario)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

		OrdenServicio orden = new OrdenServicio(request.getCliente(), request.getDescripcion(), usuario);
		orden.setClienteCedula(request.getClienteCedula());
		orden.setClienteTelefono(request.getClienteTelefono());
		orden.setClienteEmail(request.getClienteEmail());
		orden.setClienteDireccion(request.getClienteDireccion());
		orden.setEquipoTipo(request.getEquipoTipo());
		orden.setEquipoMarca(request.getEquipoMarca());
		orden.setEquipoModelo(request.getEquipoModelo());
		orden.setEquipoNumeroSerie(request.getEquipoNumeroSerie());
		orden.setEquipoAccesorios(request.getEquipoAccesorios());
		orden.setEquipoEstadoFisico(request.getEquipoEstadoFisico());
		orden.setChkEnciende(request.isChkEnciende());
		orden.setChkPantallaIntacta(request.isChkPantallaIntacta());
		orden.setChkCarcasaSinGolpes(request.isChkCarcasaSinGolpes());
		orden.setChkTornillosCompletos(request.isChkTornillosCompletos());
		orden.setChkClienteRespaldo(request.isChkClienteRespaldo());
		orden.setObservaciones(request.getObservaciones());
		orden.setFechaCreacion(LocalDateTime.now());
		orden.setFechaActualizacion(LocalDateTime.now());
		orden = ordenRepository.save(orden);

		if (request.getRepuestos() != null) {
			for (int i = 0; i < request.getRepuestos().size(); i++) {
				OrdenRepuestoItemRequest item = request.getRepuestos().get(i);
				if (item.getRepuestoId() == null || item.getRepuestoId() <= 0) {
					throw new IllegalArgumentException("El repuesto en la fila " + (i + 1) + " no tiene producto seleccionado");
				}
				if (item.getCantidad() == null || item.getCantidad() <= 0) {
					throw new IllegalArgumentException("La cantidad del repuesto en la fila " + (i + 1) + " debe ser mayor a 0");
				}
				if (item.getPrecioUnitario() == null || item.getPrecioUnitario() < 0) {
					throw new IllegalArgumentException("El precio unitario del repuesto en la fila " + (i + 1) + " es invalido");
				}
				// El stock se descuenta al aprobar la proforma, no al crear la orden (evita doble descuento)
				OrdenRepuesto ordenRepuesto = new OrdenRepuesto();
				ordenRepuesto.setOrden(orden);
				ordenRepuesto.setRepuesto(repuestoRepository.findById(item.getRepuestoId())
						.orElseThrow(() -> new IllegalArgumentException("Repuesto no encontrado: id " + item.getRepuestoId())));
				ordenRepuesto.setCantidad(item.getCantidad());
				ordenRepuesto.setPrecioUnitario(item.getPrecioUnitario());
				orden.getOrdenRepuestos().add(ordenRepuesto);
			}
			orden = ordenRepository.save(orden);
		}

		try {
			emailService.enviarNotificacionOrdenCreada(orden);
		} catch (Exception e) {
			System.err.println("No se pudo enviar el email de notificacion: " + e.getMessage());
		}

		try {
			if (orden.getClienteEmail() != null && !orden.getClienteEmail().isBlank()) {
				byte[] pdf = pdfService.generarComprobanteRecepcion(orden);
				emailService.enviarPdfOrden(orden, pdf);
			}
		} catch (Exception e) {
			System.err.println("No se pudo enviar el PDF por email: " + e.getMessage());
		}

		return toResponse(orden);
	}

	@Transactional
	public OrdenServicioResponse actualizarEstado(Long id, EstadoOrden nuevoEstado, String emailUsuario) {
		OrdenServicio orden = ordenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));
		orden.setEstado(nuevoEstado);
		orden.setFechaActualizacion(LocalDateTime.now());
		orden = ordenRepository.save(orden);
		return toResponse(orden);
	}

	@Transactional
	public OrdenServicioResponse actualizar(Long id, OrdenServicioRequest request, String emailUsuario) {
		OrdenServicio orden = ordenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));
		orden.setCliente(request.getCliente());
		orden.setClienteCedula(request.getClienteCedula());
		orden.setClienteTelefono(request.getClienteTelefono());
		orden.setClienteEmail(request.getClienteEmail());
		orden.setClienteDireccion(request.getClienteDireccion());
		orden.setDescripcion(request.getDescripcion());
		orden.setEquipoTipo(request.getEquipoTipo());
		orden.setEquipoMarca(request.getEquipoMarca());
		orden.setEquipoModelo(request.getEquipoModelo());
		orden.setEquipoNumeroSerie(request.getEquipoNumeroSerie());
		orden.setEquipoAccesorios(request.getEquipoAccesorios());
		orden.setEquipoEstadoFisico(request.getEquipoEstadoFisico());
		orden.setChkEnciende(request.isChkEnciende());
		orden.setChkPantallaIntacta(request.isChkPantallaIntacta());
		orden.setChkCarcasaSinGolpes(request.isChkCarcasaSinGolpes());
		orden.setChkTornillosCompletos(request.isChkTornillosCompletos());
		orden.setChkClienteRespaldo(request.isChkClienteRespaldo());
		orden.setObservaciones(request.getObservaciones());
		orden.setFechaActualizacion(LocalDateTime.now());
		orden = ordenRepository.save(orden);
		return toResponse(orden);
	}

	@Transactional
	public void eliminar(Long id, String emailUsuario) {
		OrdenServicio orden = ordenRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada"));
		ordenRepository.delete(orden);
	}

	private OrdenServicioResponse toResponse(OrdenServicio orden) {
		List<OrdenRepuestoResponse> repuestos = orden.getOrdenRepuestos().stream()
				.map(or -> new OrdenRepuestoResponse(
						or.getId(),
						or.getRepuesto().getId(),
						or.getRepuesto().getNombre(),
						or.getCantidad(),
						or.getPrecioUnitario(),
						or.getSubtotal()
				))
				.collect(Collectors.toList());

		String whatsappLink = null;
		String telefono = orden.getClienteTelefono();
		if (telefono != null && !telefono.isBlank()) {
			String digitos = telefono.replaceAll("[^0-9]", "");
			if (digitos.startsWith("0")) {
				digitos = "57" + digitos.substring(1);
			} else if (!digitos.startsWith("57") && digitos.length() == 10) {
				digitos = "57" + digitos;
			}
			String mensaje = "Hola " + orden.getCliente() + ", tu orden de servicio #"
					+ orden.getId() + " ha sido registrada con estado: "
					+ orden.getEstado().name() + ". Gracias por confiar en Soporte COMSOFT.";
			whatsappLink = "https://wa.me/" + digitos + "?text=" + java.net.URLEncoder.encode(mensaje, java.nio.charset.StandardCharsets.UTF_8);
		}

		return new OrdenServicioResponse(
				orden.getId(),
				orden.getCliente(),
				orden.getClienteCedula(),
				orden.getClienteTelefono(),
				orden.getClienteEmail(),
				orden.getClienteDireccion(),
				orden.getDescripcion(),
				orden.getEquipoTipo(),
				orden.getEquipoMarca(),
				orden.getEquipoModelo(),
				orden.getEquipoNumeroSerie(),
				orden.getEquipoAccesorios(),
				orden.getEquipoEstadoFisico(),
				orden.isChkEnciende(),
				orden.isChkPantallaIntacta(),
				orden.isChkCarcasaSinGolpes(),
				orden.isChkTornillosCompletos(),
				orden.isChkClienteRespaldo(),
				orden.getEstado().name(),
				orden.getUsuario() != null ? orden.getUsuario().getEmail() : null,
				orden.getFechaCreacion(),
				orden.getFechaActualizacion(),
				orden.getObservaciones(),
				repuestos,
				whatsappLink
		);
	}
}
