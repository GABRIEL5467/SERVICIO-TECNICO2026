package com.taller.serviciotecnico.publico;

import com.taller.serviciotecnico.model.EstadoProforma;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.publico.dto.ConsultaOrdenPublicaDto;
import com.taller.serviciotecnico.publico.dto.ItemProformaPublicoDto;
import com.taller.serviciotecnico.publico.dto.ProformaPublicaDto;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import com.taller.serviciotecnico.service.ProformaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/publico/consulta-orden")
public class ConsultaPublicaController {

	private static final List<EstadoProforma> PENDIENTES = List.of(EstadoProforma.BORRADOR, EstadoProforma.ENVIADA);

	private final OrdenServicioRepository ordenRepository;
	private final ProformaRepository proformaRepository;
	private final ProformaService proformaService;

	public ConsultaPublicaController(OrdenServicioRepository ordenRepository,
			ProformaRepository proformaRepository, ProformaService proformaService) {
		this.ordenRepository = ordenRepository;
		this.proformaRepository = proformaRepository;
		this.proformaService = proformaService;
	}

	@GetMapping
	public ResponseEntity<?> consulta(@RequestParam String orden,
			@RequestParam(required = false) String identificacion,
			@RequestParam(required = false) String id) {
		String doc = identificacion != null ? identificacion : id;
		Long ordenId = resolverOrdenId(orden);
		if (ordenId == null) return noEncontrada();
		OrdenServicio o = ordenRepository.findById(ordenId).orElse(null);
		if (o == null || !normalizar(doc).equals(normalizar(o.getClienteCedula()))) {
			return noEncontrada();
		}
		return ResponseEntity.ok(mapear(o));
	}

	@PostMapping("/aprobar-proforma")
	public ResponseEntity<?> aprobar(@RequestBody AprobarProformaPublicaRequest req) {
		Long ordenId = resolverOrdenId(req.numeroOrden());
		if (ordenId == null) return noEncontrada();
		OrdenServicio o = ordenRepository.findById(ordenId).orElse(null);
		if (o == null || !normalizar(req.identificacion()).equals(normalizar(o.getClienteCedula()))) {
			return noEncontrada();
		}
		try {
			proformaService.aprobarProformaPublica(ordenId, req.proformaId(), req.identificacion());
			return ResponseEntity.ok(mapear(o));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(java.util.Map.of("mensaje", e.getMessage()));
		}
	}

	private ConsultaOrdenPublicaDto mapear(OrdenServicio o) {
		Proforma proforma = proformaRepository.findByOrdenIdAndEstadoIn(o.getId(), PENDIENTES).stream().findFirst().orElse(null);
		ProformaPublicaDto proformaDto = null;
		if (proforma != null) {
			List<ItemProformaPublicoDto> items = proforma.getDetalles().stream()
					.map(d -> new ItemProformaPublicoDto(
							d.getDescripcion(),
							d.getCantidad(),
							d.getPrecioVentaConIva(),
							BigDecimal.valueOf(d.getSubtotal()),
							BigDecimal.valueOf(d.getSubtotal() * 1.15)
					))
					.toList();
			proformaDto = new ProformaPublicaDto(
					proforma.getId(),
					proforma.getNumero(),
					proforma.getEstado().name(),
					items,
					BigDecimal.valueOf(proforma.getTotal() != null ? proforma.getTotal() : 0)
			);
		}
		return new ConsultaOrdenPublicaDto(
				"ORD-" + String.format("%04d", o.getId()),
				enmascarar(o.getCliente()),
				equipoResumen(o),
				o.getDescripcion(),
				o.getFechaCreacion(),
				estadoPublico(o, proforma),
				o.getObservaciones(),
				proformaDto
		);
	}

	private String estadoPublico(OrdenServicio o, Proforma proforma) {
		if (proforma != null) return "ESPERANDO_APROBACION";
		return switch (o.getEstado()) {
			case INGRESADA -> "INGRESADO";
			case EN_PROCESO -> "EN_REPARACION";
			case TERMINADA -> "TERMINADO";
			case ENTREGADA -> "ENTREGADO";
			case ANULADA -> "TERMINADO";
		};
	}

	private String equipoResumen(OrdenServicio o) {
		StringBuilder sb = new StringBuilder();
		if (o.getEquipoTipo() != null) sb.append(o.getEquipoTipo());
		if (o.getEquipoMarca() != null) {
			if (sb.length() > 0) sb.append(" ");
			sb.append(o.getEquipoMarca());
		}
		if (o.getEquipoModelo() != null) {
			if (sb.length() > 0) sb.append(" ");
			sb.append(o.getEquipoModelo());
		}
		return sb.length() > 0 ? sb.toString() : "Equipo no especificado";
	}

	private String enmascarar(String nombre) {
		if (nombre == null) return "";
		String[] partes = nombre.trim().split("\\s+");
		if (partes.length == 0 || partes[0].isEmpty()) return "***";
		if (partes.length == 1) {
			String p = partes[0];
			return p.length() <= 2 ? p : p.charAt(0) + "***";
		}
		String apellido = partes[partes.length - 1];
		String inicial = apellido.isEmpty() ? "" : apellido.substring(0, 1);
		return partes[0] + " " + inicial + "***";
	}

	private String normalizar(String id) {
		if (id == null) return "";
		return id.replaceAll("[^0-9A-Za-z]", "").toUpperCase();
	}

	private Long resolverOrdenId(String numeroOrden) {
		if (numeroOrden == null) return null;
		String t = numeroOrden.trim();
		if (t.toUpperCase().startsWith("ORD-")) {
			try { return Long.parseLong(t.substring(4).trim()); } catch (NumberFormatException e) { return null; }
		}
		try { return Long.parseLong(t); } catch (NumberFormatException e) { return null; }
	}

	private ResponseEntity<?> noEncontrada() {
		return ResponseEntity.status(404)
				.body(java.util.Map.of("mensaje", "No encontramos una orden activa con ese número y documento de identidad."));
	}
}