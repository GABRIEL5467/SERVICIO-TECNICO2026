package com.taller.serviciotecnico.postventa.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.postventa.dto.MantenimientoPreventivoListadoDTO;
import com.taller.serviciotecnico.postventa.dto.MantenimientoPreventivoResumenDTO;
import com.taller.serviciotecnico.postventa.dto.RecordatorioMantenimientoRequest;
import com.taller.serviciotecnico.postventa.dto.RecordatorioMantenimientoResponse;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MantenimientoPreventivoService {

	private final GeminiClient geminiClient;
	private final ObjectMapper objectMapper;
	private final OrdenServicioRepository ordenServicioRepository;
	private final ClienteRepository clienteRepository;

	public MantenimientoPreventivoService(GeminiClient geminiClient, ObjectMapper objectMapper,
										   OrdenServicioRepository ordenServicioRepository,
										   ClienteRepository clienteRepository) {
		this.geminiClient = geminiClient;
		this.objectMapper = objectMapper;
		this.ordenServicioRepository = ordenServicioRepository;
		this.clienteRepository = clienteRepository;
	}

	public MantenimientoPreventivoResumenDTO resumen() {
		List<OrdenServicio> entregadas = ordenServicioRepository.findAllEntregadasOrderByFechaAsc();
		Integer total = entregadas.size();
		Integer pendientes = (int) entregadas.stream()
				.filter(o -> o.getRecordatorioMantenimientoDescartado() == null || !o.getRecordatorioMantenimientoDescartado())
				.count();
		Integer enviadas = (int) entregadas.stream()
				.filter(o -> o.getFechaUltimoRecordatorioMantenimiento() != null)
				.count();
		Integer descartadas = (int) entregadas.stream()
				.filter(o -> Boolean.TRUE.equals(o.getRecordatorioMantenimientoDescartado()))
				.count();
		return new MantenimientoPreventivoResumenDTO(total, pendientes, enviadas, descartadas);
	}

	public List<MantenimientoPreventivoListadoDTO> listado(Integer mesesIntervalo) {
		List<OrdenServicio> entregadas = ordenServicioRepository.findAllEntregadasOrderByFechaAsc();
		LocalDateTime ahora = LocalDateTime.now();
		return entregadas.stream()
				.filter(o -> Boolean.TRUE.equals(o.getRecordatorioMantenimientoDescartado()) == false)
				.map(o -> {
					LocalDateTime referencia = o.getFechaUltimoRecordatorioMantenimiento() != null
							? o.getFechaUltimoRecordatorioMantenimiento()
							: o.getFechaActualizacion();
					Long meses = ChronoUnit.MONTHS.between(referencia, ahora);
					LocalDateTime proximo = referencia.plusMonths(mesesIntervalo);
					return new MantenimientoPreventivoListadoDTO(
							o.getId(),
							o.getCliente(),
							o.getClienteTelefono(),
							o.getEquipoTipo(),
							o.getEquipoMarca(),
							o.getEquipoModelo(),
							o.getEquipoNumeroSerie(),
							o.getFechaActualizacion(),
							meses.intValue(),
							proximo,
							Boolean.TRUE.equals(o.getRecordatorioMantenimientoDescartado())
					);
				})
				.filter(dto -> dto.mesesTranscurridos() >= mesesIntervalo)
				.sorted((a, b) -> Integer.compare(b.mesesTranscurridos(), a.mesesTranscurridos()))
				.collect(Collectors.toList());
	}

	public RecordatorioMantenimientoResponse generarRecordatorio(RecordatorioMantenimientoRequest request) {
		OrdenServicio orden = ordenServicioRepository.findById(request.ordenId())
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada: " + request.ordenId()));

		String mensajeIA = generarMensajeIA(request);
		String telefono = request.telefono() != null ? request.telefono() : (orden.getClienteTelefono() != null ? orden.getClienteTelefono() : "");
		String enlaceWhatsApp = "https://wa.me/" + telefono + "?text=" + java.net.URLEncoder.encode(mensajeIA, java.nio.charset.StandardCharsets.UTF_8);

		return new RecordatorioMantenimientoResponse(orden.getId(), mensajeIA, enlaceWhatsApp);
	}

	public void marcarEnviado(Long ordenId) {
		OrdenServicio orden = ordenServicioRepository.findById(ordenId)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada: " + ordenId));
		orden.setFechaUltimoRecordatorioMantenimiento(LocalDateTime.now());
		orden.setRecordatorioMantenimientoDescartado(false);
		ordenServicioRepository.save(orden);
	}

	public void descartar(Long ordenId) {
		OrdenServicio orden = ordenServicioRepository.findById(ordenId)
				.orElseThrow(() -> new IllegalArgumentException("Orden de servicio no encontrada: " + ordenId));
		orden.setRecordatorioMantenimientoDescartado(true);
		ordenServicioRepository.save(orden);
	}

	private String generarMensajeIA(RecordatorioMantenimientoRequest request) {
		try {
			String prompt = """
				Eres un asistente de post-venta de un taller de servicio técnico en Ecuador.
				Redacta un mensaje corto, amable y profesional para enviar por WhatsApp a un cliente,
				recordándole que su equipo ya cumple el periodo de mantenimiento preventivo sugerido.

				DATOS:
				- Cliente: %s
				- Equipo: %s
				- Intervalo de mantenimiento: %s meses
				- Teléfono: %s

				DEVUELVE SOLO UN OBJETO JSON VALIDO con una clave:
				1. "mensaje": texto del mensaje en español, máximo 2 oraciones, incluye un llamado a acción para agendar la cita de mantenimiento preventivo.
				No incluyas texto adicional fuera del JSON.
				""".formatted(
					request.nombreCliente() != null ? request.nombreCliente() : "Cliente",
					request.equipo() != null ? request.equipo() : "su equipo",
					request.mesesIntervalo() != null ? request.mesesIntervalo() : 6,
					request.telefono() != null ? request.telefono() : ""
				);

			String jsonTexto = geminiClient.generarJsonDesdeTexto(prompt, 0.4);
			JsonNode root = objectMapper.readTree(jsonTexto);
			JsonNode mensajeNode = root.path("mensaje");
			if (!mensajeNode.isMissingNode() && !mensajeNode.isNull()) {
				return mensajeNode.asText();
			}
		} catch (Exception ignored) {
		}
		return String.format("Hola %s, es momento de realizar el mantenimiento preventivo de tu %s (%s meses). Por favor agenda tu cita en nuestro taller. Gracias por confiar en nosotros.",
				request.nombreCliente() != null ? request.nombreCliente() : "Cliente",
				request.equipo() != null ? request.equipo() : "equipo",
				request.mesesIntervalo() != null ? request.mesesIntervalo() : 6);
	}
}
