package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.AnalistaRequest;
import com.taller.serviciotecnico.dto.AnalistaResponse;
import com.taller.serviciotecnico.dto.AnalizarOrdenIARequest;
import com.taller.serviciotecnico.dto.AnalizarOrdenIAResponse;
import com.taller.serviciotecnico.dto.ControlCalidadRequest;
import com.taller.serviciotecnico.dto.ControlCalidadResponse;
import com.taller.serviciotecnico.dto.AntecedenteRequest;
import com.taller.serviciotecnico.dto.AntecedenteResponse;
import com.taller.serviciotecnico.dto.EtiquetaIARequest;
import com.taller.serviciotecnico.dto.EtiquetaIAResponse;
import com.taller.serviciotecnico.dto.FacturaScanRequest;
import com.taller.serviciotecnico.dto.FacturaScanResponse;
import com.taller.serviciotecnico.dto.TransferenciaIaRequest;
import com.taller.serviciotecnico.dto.TransferenciaIaResponse;
import com.taller.serviciotecnico.dto.VozRecepcionRequest;
import com.taller.serviciotecnico.dto.VozRecepcionResponse;
import com.taller.serviciotecnico.dto.CobranzaIaRequest;
import com.taller.serviciotecnico.dto.CobranzaIaResponse;
import com.taller.serviciotecnico.dto.GarantiaIaRequest;
import com.taller.serviciotecnico.dto.GarantiaIaResponse;
import com.taller.serviciotecnico.service.AnalistaNegocioService;
import com.taller.serviciotecnico.service.ControlCalidadService;
import com.taller.serviciotecnico.service.FacturaIaService;
import com.taller.serviciotecnico.service.GeminiService;
import com.taller.serviciotecnico.service.MemoriaTallerService;
import com.taller.serviciotecnico.service.TransferenciaIaService;
import com.taller.serviciotecnico.service.VozRecepcionIaService;
import com.taller.serviciotecnico.ia.PredictorComprasIaService;
import com.taller.serviciotecnico.ia.dto.PredictorComprasResponse;
import com.taller.serviciotecnico.service.CobranzaIaService;
import com.taller.serviciotecnico.service.GarantiaIaService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ia")
public class IaController {

	private final GeminiService geminiService;
	private final MemoriaTallerService memoriaTallerService;
	private final AnalistaNegocioService analistaNegocioService;
	private final ControlCalidadService controlCalidadService;
	private final FacturaIaService facturaIaService;
	private final TransferenciaIaService transferenciaIaService;
	private final VozRecepcionIaService vozRecepcionIaService;
	private final CobranzaIaService cobranzaIaService;
	private final GarantiaIaService garantiaIaService;
	private final PredictorComprasIaService predictorComprasIaService;

	public IaController(GeminiService geminiService, MemoriaTallerService memoriaTallerService,
						AnalistaNegocioService analistaNegocioService, ControlCalidadService controlCalidadService,
						FacturaIaService facturaIaService, TransferenciaIaService transferenciaIaService,
						VozRecepcionIaService vozRecepcionIaService, CobranzaIaService cobranzaIaService,
						GarantiaIaService garantiaIaService, PredictorComprasIaService predictorComprasIaService) {
		this.geminiService = geminiService;
		this.memoriaTallerService = memoriaTallerService;
		this.analistaNegocioService = analistaNegocioService;
		this.controlCalidadService = controlCalidadService;
		this.facturaIaService = facturaIaService;
		this.transferenciaIaService = transferenciaIaService;
		this.vozRecepcionIaService = vozRecepcionIaService;
		this.cobranzaIaService = cobranzaIaService;
		this.garantiaIaService = garantiaIaService;
		this.predictorComprasIaService = predictorComprasIaService;
	}

	@PostMapping("/leer-etiqueta")
	public ResponseEntity<EtiquetaIAResponse> leerEtiqueta(@RequestBody EtiquetaIARequest request,
														   @AuthenticationPrincipal UserDetails userDetails) {
		EtiquetaIAResponse respuesta = geminiService.leerEtiqueta(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/analizar-orden")
	public ResponseEntity<AnalizarOrdenIAResponse> analizarOrden(@RequestBody AnalizarOrdenIARequest request,
																 @AuthenticationPrincipal UserDetails userDetails) {
		AnalizarOrdenIAResponse respuesta = geminiService.analizarOrden(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/buscar-antecedentes")
	public ResponseEntity<AntecedenteResponse> buscarAntecedentes(@RequestBody AntecedenteRequest request,
																  @AuthenticationPrincipal UserDetails userDetails) {
		AntecedenteResponse respuesta = memoriaTallerService.buscarAntecedentes(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/analista-negocio")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<AnalistaResponse> analistaNegocio(@RequestBody AnalistaRequest request,
															@AuthenticationPrincipal UserDetails userDetails) {
		AnalistaResponse respuesta = analistaNegocioService.analizar(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/control-calidad")
	public ResponseEntity<ControlCalidadResponse> controlCalidad(@RequestBody ControlCalidadRequest request,
																 @AuthenticationPrincipal UserDetails userDetails) {
		ControlCalidadResponse respuesta = controlCalidadService.analizar(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/escanear-factura")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION')")
	public ResponseEntity<FacturaScanResponse> escanearFactura(@RequestBody FacturaScanRequest request,
															  @AuthenticationPrincipal UserDetails userDetails) {
		FacturaScanResponse respuesta = facturaIaService.escanear(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/leer-transferencia")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<TransferenciaIaResponse> leerTransferencia(@RequestBody TransferenciaIaRequest request,
																	 @AuthenticationPrincipal UserDetails userDetails) {
		TransferenciaIaResponse respuesta = transferenciaIaService.validarTransferencia(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/parsear-orden-voz")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<VozRecepcionResponse> parsearOrdenVoz(@RequestBody VozRecepcionRequest request,
																@AuthenticationPrincipal UserDetails userDetails) {
		VozRecepcionResponse respuesta = vozRecepcionIaService.parsearOrdenVoz(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/redactar-cobranza")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<CobranzaIaResponse> redactarCobranza(@RequestBody CobranzaIaRequest request,
																@AuthenticationPrincipal UserDetails userDetails) {
		CobranzaIaResponse respuesta = cobranzaIaService.generarMensajesCobranza(request);
		return ResponseEntity.ok(respuesta);
	}

	@PostMapping("/evaluar-garantia")
	@PreAuthorize("hasAnyRole('ADMIN','RECEPCION','TECNICO')")
	public ResponseEntity<GarantiaIaResponse> evaluarGarantia(@RequestBody GarantiaIaRequest request,
																@AuthenticationPrincipal UserDetails userDetails) {
		GarantiaIaResponse respuesta = garantiaIaService.evaluarGarantia(request);
		return ResponseEntity.ok(respuesta);
	}

	@GetMapping("/predictor-compras")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<PredictorComprasResponse> predictorCompras() {
		return ResponseEntity.ok(predictorComprasIaService.predecir());
	}
}
