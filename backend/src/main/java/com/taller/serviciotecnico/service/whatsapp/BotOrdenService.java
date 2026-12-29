package com.taller.serviciotecnico.service.whatsapp;

import com.taller.serviciotecnico.dto.DetalleContextoDTO;
import com.taller.serviciotecnico.dto.OrdenContextoDTO;
import com.taller.serviciotecnico.model.EstadoOrden;
import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.model.TipoDetalleProforma;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.service.RepuestoService;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BotOrdenService {

	private static final List<EstadoProforma> ESTADOS_PENDIENTE = Arrays.asList(
			EstadoProforma.BORRADOR, EstadoProforma.ENVIADA
	);

	private static final List<EstadoOrden> ESTADOS_ENTREGADA = Arrays.asList(
			EstadoOrden.ENTREGADA, EstadoOrden.ANULADA
	);

	private final OrdenServicioRepository ordenRepository;
	private final ProformaRepository proformaRepository;
	private final RepuestoService repuestoService;

	public BotOrdenService(OrdenServicioRepository ordenRepository,
			ProformaRepository proformaRepository, RepuestoService repuestoService) {
		this.ordenRepository = ordenRepository;
		this.proformaRepository = proformaRepository;
		this.repuestoService = repuestoService;
	}

	/**
 	 * Busca todas las órdenes activas (no entregadas/anuladas) del cliente
 	 * identificado por su teléfono, normalizando tanto `099...` como `59399...`.
 	 */
 	public List<OrdenContextoDTO> obtenerOrdenesActivasPorTelefono(String telefonoRemitente) {
 		List<String> telefonos = variantesTelefono(telefonoRemitente);
 		if (telefonos.isEmpty()) {
 			return List.of();
 		}

 		String canonicoRemitente = canonicalTelefono(telefonoRemitente);
 		List<OrdenServicio> ordenes = ordenRepository.findAllWithRepuestos();
 		return ordenes.stream()
 				.filter(o -> !ESTADOS_ENTREGADA.contains(o.getEstado()))
 				.filter(o -> {
 					String telefonoOrden = canonicalTelefono(o.getClienteTelefono());
 					return telefonos.contains(telefonoOrden)
 							|| (canonicoRemitente != null && canonicoRemitente.equals(telefonoOrden));
 				})
 				.map(this::toContexto)
 				.collect(Collectors.toList());
 	}

	/**
	 * Obtiene las proformas pendientes (BORRADOR/ENVIADA) de una orden.
	 */
	public List<Proforma> obtenerProformasPendientes(Long ordenId) {
		return proformaRepository.findByOrdenIdAndEstadoIn(ordenId, ESTADOS_PENDIENTE);
	}

	/**
	 * Aprueba una proforma por WhatsApp de forma transaccional y segura:
	 * <ul>
	 * <li>Valida que la proforma exista.</li>
	 * <li>Valida que la proforma pertenezca al teléfono del cliente (coincidencia
	 *     normalizada).</li>
	 * <li>Valida que la proforma esté pendiente (BORRADOR o ENVIADA).</li>
	 * <li>Pasa la proforma a APROBADA y la orden a EN_PROCESO.</li>
	 * <li>Descuenta el stock de los repuestos de forma transaccional.</li>
	 * </ul>
	 */
	@Transactional
	public Proforma aprobarProformaPorWhatsapp(Long proformaId, String telefonoCliente) {
		Proforma proforma = proformaRepository.findById(proformaId)
				.orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada: id " + proformaId));

		OrdenServicio orden = proforma.getOrden();
		if (orden == null) {
			throw new IllegalArgumentException("La proforma no tiene una orden asociada");
		}

		String telefonoCanonico = canonicalTelefono(telefonoCliente);
		String telefonoOrden = canonicalTelefono(orden.getClienteTelefono());
		if (telefonoCanonico == null || !telefonoCanonico.equals(telefonoOrden)) {
			throw new IllegalArgumentException(
					"La proforma no pertenece al número de teléfono proporcionado");
		}

		if (!ESTADOS_PENDIENTE.contains(proforma.getEstado())) {
			throw new IllegalArgumentException(
					"Solo se pueden aprobar proformas en estado pendiente (BORRADOR o ENVIADA). Estado actual: "
							+ proforma.getEstado());
		}

		proforma.setEstado(EstadoProforma.APROBADA);
		proforma.setFechaAprobacion(LocalDateTime.now());
		proformaRepository.save(proforma);

		for (ProformaDetalle detalle : proforma.getDetalles()) {
			if (detalle.getTipo() == TipoDetalleProforma.REPUESTO && detalle.getRepuesto() != null) {
				repuestoService.descontarStock(detalle.getRepuesto().getId(), detalle.getCantidad());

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

		return proforma;
	}

	private OrdenContextoDTO toContexto(OrdenServicio orden) {
		List<DetalleContextoDTO> detalles = new ArrayList<>();
		Double subtotal = 0.0;
		if (orden.getOrdenRepuestos() != null) {
			for (var r : orden.getOrdenRepuestos()) {
				Double precio = r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0.0;
				Integer cant = r.getCantidad() != null ? r.getCantidad() : 0;
				Double sub = precio * cant;
				subtotal += sub;
				detalles.add(new DetalleContextoDTO(
						r.getRepuesto() != null ? r.getRepuesto().getNombre() : "Repuesto",
						"REPUESTO", cant, precio, sub));
			}
		}
		Double ivaMonto = subtotal * 0.15;
		Double total = subtotal + ivaMonto;

		List<Proforma> pendientes = obtenerProformasPendientes(orden.getId());
		Boolean proformaPendiente = !pendientes.isEmpty();
		Long proformaId = null;
		String numeroProforma = null;
		if (proformaPendiente) {
			Proforma p = pendientes.get(0);
			proformaId = p.getId();
			numeroProforma = p.getNumero();
			subtotal = p.getSubtotal() != null ? p.getSubtotal() : subtotal;
			ivaMonto = p.getIvaMonto() != null ? p.getIvaMonto() : ivaMonto;
			total = p.getTotal() != null ? p.getTotal() : total;
		}

		return new OrdenContextoDTO(
				orden.getId(),
				orden.getId() != null ? "#" + orden.getId() : "-",
				orden.getCliente(),
				equipoTexto(orden),
				orden.getDescripcion(),
				orden.getEstado() != null ? orden.getEstado().name() : "-",
				orden.getFechaCreacion(),
				detalles,
				subtotal,
				ivaMonto,
				total,
				proformaPendiente,
				proformaId,
				numeroProforma
		);
	}

	private String equipoTexto(OrdenServicio orden) {
		StringBuilder sb = new StringBuilder();
		if (orden.getEquipoTipo() != null) {
			sb.append(orden.getEquipoTipo());
		}
		if (orden.getEquipoMarca() != null) {
			if (sb.length() > 0) {
				sb.append(" ");
			}
			sb.append(orden.getEquipoMarca());
		}
		if (orden.getEquipoModelo() != null) {
			if (sb.length() > 0) {
				sb.append(" ");
			}
			sb.append(orden.getEquipoModelo());
		}
		return sb.length() > 0 ? sb.toString() : "No especificado";
	}

	private List<String> variantesTelefono(String telefono) {
		if (telefono == null || telefono.isBlank()) {
			return List.of();
		}
	 String digitos = telefono.replaceAll("[^0-9]", "");
		if (digitos.isEmpty()) {
			return List.of();
		}
		List<String> variantes = new ArrayList<>();
		variantes.add(digitos);
		String canonico = canonicalTelefono(digitos);
		if (canonico != null && !canonico.equals(digitos)) {
			variantes.add(canonico);
		}
		// Variante con formato local 099... si es internacional
		if (digitos.startsWith("593") && digitos.length() > 3) {
			variantes.add("0" + digitos.substring(3));
		}
		return variantes;
	}

	private String canonicalTelefono(String telefono) {
		if (telefono == null || telefono.isBlank()) {
			return null;
		}
		String digitos = telefono.replaceAll("[^0-9]", "");
		if (digitos.isEmpty()) {
			return null;
		}
		if (digitos.startsWith("0")) {
			return "593" + digitos.substring(1);
		}
		return digitos;
	}
}
