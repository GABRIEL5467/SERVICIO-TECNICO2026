package com.taller.serviciotecnico.rma.service;

import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.rma.GarantiaProveedorRma;
import com.taller.serviciotecnico.rma.dto.ImeiBusquedaResponse;
import com.taller.serviciotecnico.rma.dto.RmaKpisDTO;
import com.taller.serviciotecnico.rma.dto.RmaListadoDTO;
import com.taller.serviciotecnico.rma.dto.RmaRegistroRequest;
import com.taller.serviciotecnico.rma.dto.RmaRegistroResponse;
import com.taller.serviciotecnico.rma.dto.RmaResolucionRequest;
import com.taller.serviciotecnico.rma.dto.RmaResolucionResponse;
import com.taller.serviciotecnico.rma.GarantiaProveedorRmaRepository;
import com.taller.serviciotecnico.repository.CompraFacturaRepository;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import com.taller.serviciotecnico.kardex.KardexService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class RmaProveedorService {

	private final GarantiaProveedorRmaRepository rmaRepository;
	private final ProductoSerieRepository productoSerieRepository;
	private final RepuestoRepository repuestoRepository;
	private final CompraFacturaRepository compraFacturaRepository;
	private final KardexService kardexService;

	public RmaProveedorService(GarantiaProveedorRmaRepository rmaRepository,
							   ProductoSerieRepository productoSerieRepository,
							   RepuestoRepository repuestoRepository,
							   CompraFacturaRepository compraFacturaRepository,
							   KardexService kardexService) {
		this.rmaRepository = rmaRepository;
		this.productoSerieRepository = productoSerieRepository;
		this.repuestoRepository = repuestoRepository;
		this.compraFacturaRepository = compraFacturaRepository;
		this.kardexService = kardexService;
	}

	@Transactional(readOnly = true)
	public ImeiBusquedaResponse buscarImei(String imei) {
		String imeiLimpio = imei != null ? imei.trim() : "";
		Optional<ProductoSerie> serieOpt = productoSerieRepository.findByNumeroSerieIgnoreCase(imeiLimpio);

		if (serieOpt.isEmpty()) {
			throw new IllegalArgumentException("El IMEI/Serie " + imeiLimpio + " no está registrado en el inventario.");
		}

		ProductoSerie serie = serieOpt.get();
		Repuesto producto = serie.getProducto();

		Optional<GarantiaProveedorRma> rmaAbiertoOpt = rmaRepository.findAbiertoByImei(imeiLimpio);
		Boolean existeRmaAbierto = rmaAbiertoOpt.isPresent();

		String proveedor = null;
		LocalDateTime fechaCompra = null;
		String numeroFacturaCompra = serie.getNumeroFacturaCompra();
		if (numeroFacturaCompra != null && !numeroFacturaCompra.isBlank()) {
			Optional<CompraFactura> facturaOpt = compraFacturaRepository.findByNumeroFactura(numeroFacturaCompra);
			if (facturaOpt.isPresent()) {
				CompraFactura factura = facturaOpt.get();
				proveedor = factura.getProveedor();
				fechaCompra = factura.getFechaEmision();
			}
		}

		return new ImeiBusquedaResponse(
				producto.getId(),
				producto.getCodigo(),
				producto.getNombre(),
				producto.getDescripcion(),
				producto.getCostoPromedio(),
				producto.getStock(),
				serie.getEstado() != null ? serie.getEstado().name() : null,
				proveedor,
				numeroFacturaCompra,
				fechaCompra,
				existeRmaAbierto
		);
	}

	@Transactional
	public RmaRegistroResponse registrarEnvio(RmaRegistroRequest request, String usuario) {
		String imei = request.numeroSerieImei() != null ? request.numeroSerieImei().trim() : "";

		Optional<ProductoSerie> serieOpt = productoSerieRepository.findByNumeroSerieIgnoreCase(imei);
		if (serieOpt.isEmpty()) {
			throw new IllegalArgumentException("El IMEI/Serie " + imei + " no existe en el inventario.");
		}

		boolean yaAbierto = rmaRepository.findAbiertoByImei(imei).isPresent();
		if (yaAbierto) {
			throw new IllegalArgumentException("Ya existe un RMA abierto para el IMEI/Serie " + imei + ".");
		}

		ProductoSerie serie = serieOpt.get();
		Repuesto producto = serie.getProducto();

		Long totalExistente = rmaRepository.count();
		String codigoRma = String.format("RMA-%04d", totalExistente + 1);

		GarantiaProveedorRma rma = new GarantiaProveedorRma();
		rma.setProducto(producto);
		rma.setNumeroSerieImeiOriginal(imei);
		rma.setProveedorNombre(request.proveedorNombre());
		rma.setNumeroFacturaCompraRef(request.numeroFacturaCompraRef());
		rma.setMotivoFalla(request.motivoFalla());
		rma.setFechaEnvioProveedor(LocalDateTime.now());
		rma.setEstadoRma("ENVIADO_PROVEEDOR");
		rma.setUsuarioRegistro(usuario);
		rma.setCodigoRma(codigoRma);

		rmaRepository.save(rma);

		EstadoProductoSerie estadoActual = serie.getEstado();
		serie.setEstado(EstadoProductoSerie.EN_GARANTIA_PROVEEDOR);
		serie.setFechaSalida(LocalDateTime.now());
		productoSerieRepository.save(serie);

		if (estadoActual == EstadoProductoSerie.DISPONIBLE) {
			Integer stockAnterior = producto.getStock() != null ? producto.getStock() : 0;
			Integer stockNuevo = stockAnterior - 1;
			producto.setStock(stockNuevo);
			repuestoRepository.save(producto);

			kardexService.registrarMovimiento(
					producto,
					"SALIDA_GARANTIA_PROVEEDOR",
					codigoRma,
					1,
					stockAnterior,
					stockNuevo,
					producto.getCostoPromedio(),
					imei,
					usuario,
					"Envío a garantía proveedor - IMEI: " + imei + " - RMA: " + codigoRma
			);
		}

		return new RmaRegistroResponse(rma.getId(), rma.getCodigoRma(), rma.getEstadoRma(),
				"RMA " + codigoRma + " registrado correctamente.");
	}

	@Transactional
	public RmaResolucionResponse resolver(Long id, RmaResolucionRequest request, String usuario) {
		GarantiaProveedorRma rma = rmaRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("RMA no encontrado: " + id));

		if (!"ENVIADO_PROVEEDOR".equals(rma.getEstadoRma())) {
			throw new IllegalArgumentException("El RMA " + rma.getCodigoRma() + " ya está cerrado.");
		}

		String resolucionTipo = request.resolucionTipo();
		ProductoSerie serie = productoSerieRepository.findByNumeroSerieIgnoreCase(rma.getNumeroSerieImeiOriginal())
				.orElseThrow(() -> new IllegalArgumentException("ProductoSerie no encontrada para el IMEI del RMA."));
		Repuesto producto = serie.getProducto();

		rma.setResolucionTipo(resolucionTipo);
		rma.setNumeroSerieImeiNuevo(request.numeroSerieImeiNuevo());
		rma.setNumeroNotaCredito(request.numeroNotaCredito());
		rma.setObservacionCierre(request.observacionCierre());
		rma.setFechaCierre(LocalDateTime.now());
		rma.setUsuarioRegistro(usuario);

		switch (resolucionTipo) {
			case "CAMBIO_UNIDAD_NUEVA" -> {
				serie.setEstado(EstadoProductoSerie.BAJA_GARANTIA);
				productoSerieRepository.save(serie);

				ProductoSerie nuevaSerie = new ProductoSerie(producto, request.numeroSerieImeiNuevo());
				nuevaSerie.setEstado(EstadoProductoSerie.DISPONIBLE);
				nuevaSerie.setFechaIngreso(LocalDateTime.now());
				nuevaSerie.setNumeroFacturaCompra(rma.getNumeroFacturaCompraRef());
				productoSerieRepository.save(nuevaSerie);

				Integer stockAnterior = producto.getStock() != null ? producto.getStock() : 0;
				Integer stockNuevo = stockAnterior + 1;
				producto.setStock(stockNuevo);
				repuestoRepository.save(producto);

				kardexService.registrarMovimiento(
						producto,
						"ENTRADA_CAMBIO_RMA",
						rma.getCodigoRma(),
						1,
						stockAnterior,
						stockNuevo,
						producto.getCostoPromedio(),
						request.numeroSerieImeiNuevo(),
						usuario,
						"Entrada por cambio RMA - IMEI nuevo: " + request.numeroSerieImeiNuevo() + " - RMA: " + rma.getCodigoRma()
				);
				rma.setEstadoRma("CERRADO_CAMBIO_FISICO");
			}
			case "REPARADO_MISMO_IMEI" -> {
				serie.setEstado(EstadoProductoSerie.DISPONIBLE);
				serie.setFechaSalida(null);
				productoSerieRepository.save(serie);

				Integer stockAnterior = producto.getStock() != null ? producto.getStock() : 0;
				Integer stockNuevo = stockAnterior + 1;
				producto.setStock(stockNuevo);
				repuestoRepository.save(producto);

				kardexService.registrarMovimiento(
						producto,
						"ENTRADA_RETORNO_RMA",
						rma.getCodigoRma(),
						1,
						stockAnterior,
						stockNuevo,
						producto.getCostoPromedio(),
						rma.getNumeroSerieImeiOriginal(),
						usuario,
						"Retorno reparación RMA - IMEI: " + rma.getNumeroSerieImeiOriginal() + " - RMA: " + rma.getCodigoRma()
				);
				rma.setEstadoRma("CERRADO_CAMBIO_FISICO");
			}
			case "NOTA_CREDITO" -> {
				serie.setEstado(EstadoProductoSerie.BAJA_GARANTIA);
				productoSerieRepository.save(serie);
				rma.setEstadoRma("CERRADO_NOTA_CREDITO");
			}
			case "RECHAZADO" -> {
				serie.setEstado(EstadoProductoSerie.DEFECTUOSO);
				productoSerieRepository.save(serie);
				rma.setEstadoRma("RECHAZADO_PROVEEDOR");
			}
			default -> throw new IllegalArgumentException("Tipo de resolución no válido: " + resolucionTipo);
		}

		rmaRepository.save(rma);

		return new RmaResolucionResponse(rma.getId(), rma.getCodigoRma(), rma.getEstadoRma(),
				rma.getResolucionTipo(), "RMA " + rma.getCodigoRma() + " resuelto correctamente.");
	}

	@Transactional(readOnly = true)
	public RmaListadoDTO listadoConKpis() {
		List<GarantiaProveedorRma> todos = rmaRepository.findAllOrderByFechaEnvioDesc();

		Long abiertos = todos.stream().filter(r -> "ENVIADO_PROVEEDOR".equals(r.getEstadoRma())).count();
		Long cerradosCambio = todos.stream().filter(r -> "CERRADO_CAMBIO_FISICO".equals(r.getEstadoRma())).count();
		Long cerradosNC = todos.stream().filter(r -> "CERRADO_NOTA_CREDITO".equals(r.getEstadoRma())).count();
		Long rechazados = todos.stream().filter(r -> "RECHAZADO_PROVEEDOR".equals(r.getEstadoRma())).count();

		RmaKpisDTO kpis = new RmaKpisDTO(
				abiertos.intValue(),
				cerradosCambio.intValue(),
				cerradosNC.intValue(),
				rechazados.intValue()
		);

		List<RmaListadoDTO> listado = todos.stream().map(r -> new RmaListadoDTO(
				r.getId(),
				r.getCodigoRma(),
				r.getFechaEnvioProveedor(),
				r.getProducto() != null ? r.getProducto().getNombre() : null,
				r.getProducto() != null ? r.getProducto().getCodigo() : null,
				r.getNumeroSerieImeiOriginal(),
				r.getProveedorNombre(),
				r.getNumeroFacturaCompraRef(),
				r.getMotivoFalla(),
				r.getEstadoRma(),
				r.getResolucionTipo(),
				r.getNumeroSerieImeiNuevo(),
				r.getNumeroNotaCredito(),
				r.getFechaCierre(),
				r.getUsuarioRegistro()
		)).toList();

		return new RmaListadoDTO(
				null, null, null, "__KPIS__", "__KPIS__", null, null, null, null, null, null, null, null, null, null
		);
	}

	public RmaKpisDTO obtenerKpis() {
		List<GarantiaProveedorRma> todos = rmaRepository.findAllOrderByFechaEnvioDesc();
		return new RmaKpisDTO(
				(int) todos.stream().filter(r -> "ENVIADO_PROVEEDOR".equals(r.getEstadoRma())).count(),
				(int) todos.stream().filter(r -> "CERRADO_CAMBIO_FISICO".equals(r.getEstadoRma())).count(),
				(int) todos.stream().filter(r -> "CERRADO_NOTA_CREDITO".equals(r.getEstadoRma())).count(),
				(int) todos.stream().filter(r -> "RECHAZADO_PROVEEDOR".equals(r.getEstadoRma())).count()
		);
	}

	public List<RmaListadoDTO> listado() {
		return rmaRepository.findAllOrderByFechaEnvioDesc().stream().map(r -> new RmaListadoDTO(
				r.getId(),
				r.getCodigoRma(),
				r.getFechaEnvioProveedor(),
				r.getProducto() != null ? r.getProducto().getNombre() : null,
				r.getProducto() != null ? r.getProducto().getCodigo() : null,
				r.getNumeroSerieImeiOriginal(),
				r.getProveedorNombre(),
				r.getNumeroFacturaCompraRef(),
				r.getMotivoFalla(),
				r.getEstadoRma(),
				r.getResolucionTipo(),
				r.getNumeroSerieImeiNuevo(),
				r.getNumeroNotaCredito(),
				r.getFechaCierre(),
				r.getUsuarioRegistro()
		)).toList();
	}
}
