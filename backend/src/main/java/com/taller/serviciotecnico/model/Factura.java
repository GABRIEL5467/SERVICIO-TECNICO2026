package com.taller.serviciotecnico.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "facturas", uniqueConstraints = @UniqueConstraint(name = "uk_factura_numero_completo", columnNames = "numero_factura_completo"))
public class Factura {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "establecimiento", nullable = false, length = 3)
	private String establecimiento = "001";

	@Column(name = "punto_emision", nullable = false, length = 3)
	private String puntoEmision = "001";

	@Column(name = "secuencial", nullable = false, length = 9)
	private String secuencial = "000000001";

	@Column(name = "numero_factura_completo", nullable = false, length = 30)
	private String numeroFacturaCompleto;

	@NotNull
	@Column(name = "fecha_emision", nullable = false)
	private LocalDateTime fechaEmision = LocalDateTime.now();

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "cliente_id", nullable = false)
	private Cliente cliente;

	@Column(name = "orden_servicio_id")
	private Long ordenServicioId;

	@Column(name = "proforma_id")
	private Long proformaId;

	@Column(name = "forma_pago_sri", nullable = false, length = 60)
	private String formaPagoSri = "01";

	@DecimalMin("0")
	@Column(name = "subtotal15", nullable = false, precision = 14, scale = 2)
	private BigDecimal subtotal15 = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "subtotal0", nullable = false, precision = 14, scale = 2)
	private BigDecimal subtotal0 = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "total_descuento", nullable = false, precision = 14, scale = 2)
	private BigDecimal totalDescuento = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "valor_iva15", nullable = false, precision = 14, scale = 2)
	private BigDecimal valorIva15 = BigDecimal.ZERO;

	@DecimalMin("0")
	@Column(name = "total_factura", nullable = false, precision = 14, scale = 2)
	private BigDecimal totalFactura = BigDecimal.ZERO;

	@Column(name = "estado_factura", nullable = false, length = 20)
	private String estadoFactura = "EMITIDA_INTERNA";

	@Size(max = 100)
	@Column(name = "clave_acceso_sri", length = 100)
	private String claveAccesoSri;

	@Size(max = 50)
	@Column(name = "numero_autorizacion_sri", length = 50)
	private String numeroAutorizacionSri;

	@Size(max = 500)
	@Column(name = "xml_autorizado_url", length = 500)
	private String xmlAutorizadoUrl;

	@Size(max = 100)
	@Column(name = "usuario_emisor", length = 100)
	private String usuarioEmisor;

	@Size(max = 1000)
	@Column(name = "observaciones", length = 1000)
	private String observaciones;

	@Size(max = 50)
	@Column(name = "numero_comprobante_transferencia", length = 50)
	private String numeroComprobanteTransferencia;

	@Size(max = 50)
	@Column(name = "banco_origen_transferencia", length = 50)
	private String bancoOrigenTransferencia;

	@Column(name = "monto_transferencia", precision = 12, scale = 2)
	private java.math.BigDecimal montoTransferencia;

	@Column(name = "condicion_pago", length = 20)
	private String condicionPago = "CONTADO";

	@Column(name = "dias_credito")
	private Integer diasCredito = 0;

	@Column(name = "fecha_vencimiento")
	private java.time.LocalDate fechaVencimiento;

	@Column(name = "monto_pagado", precision = 12, scale = 2)
	private BigDecimal montoPagado = BigDecimal.ZERO;

	@Column(name = "saldo_pendiente", precision = 12, scale = 2)
	private BigDecimal saldoPendiente = BigDecimal.ZERO;

	@Column(name = "estado_pago", length = 20)
	private String estadoPago = "PAGADA";

	@Column(name = "series_imeis_vendidos", columnDefinition = "TEXT")
	private String seriesImeisVendidos;

	@Column(name = "plazo_meses")
	private Integer plazoMeses;

	@Column(name = "numero_cuotas")
	private Integer numeroCuotas = 1;

	@Column(name = "porcentaje_interes", precision = 5, scale = 2)
	private BigDecimal porcentajeInteres = new BigDecimal("3.76");

	@Column(name = "valor_interes_total", precision = 12, scale = 2)
	private BigDecimal valorInteresTotal = BigDecimal.ZERO;

	@Column(name = "total_con_interes", precision = 12, scale = 2)
	private BigDecimal totalConInteres;

	@Column(name = "valor_cuota_mensual", precision = 12, scale = 2)
	private BigDecimal valorCuotaMensual;

	@Column(name = "monto_con_intereses", precision = 12, scale = 2)
	private BigDecimal montoConIntereses;

	@OneToMany(mappedBy = "factura", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<FacturaDetalle> detalles = new ArrayList<>();

	public Factura() {
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }

	public String getEstablecimiento() { return establecimiento; }
	public void setEstablecimiento(String establecimiento) { this.establecimiento = establecimiento; }

	public String getPuntoEmision() { return puntoEmision; }
	public void setPuntoEmision(String puntoEmision) { this.puntoEmision = puntoEmision; }

	public String getSecuencial() { return secuencial; }
	public void setSecuencial(String secuencial) { this.secuencial = secuencial; }

	public String getNumeroFacturaCompleto() { return numeroFacturaCompleto; }
	public void setNumeroFacturaCompleto(String numeroFacturaCompleto) { this.numeroFacturaCompleto = numeroFacturaCompleto; }

	public LocalDateTime getFechaEmision() { return fechaEmision; }
	public void setFechaEmision(LocalDateTime fechaEmision) { this.fechaEmision = fechaEmision; }

	public Cliente getCliente() { return cliente; }
	public void setCliente(Cliente cliente) { this.cliente = cliente; }

	public Long getOrdenServicioId() { return ordenServicioId; }
	public void setOrdenServicioId(Long ordenServicioId) { this.ordenServicioId = ordenServicioId; }

	public Long getProformaId() { return proformaId; }
	public void setProformaId(Long proformaId) { this.proformaId = proformaId; }

	public String getFormaPagoSri() { return formaPagoSri; }
	public void setFormaPagoSri(String formaPagoSri) { this.formaPagoSri = formaPagoSri; }

	public BigDecimal getSubtotal15() { return subtotal15; }
	public void setSubtotal15(BigDecimal subtotal15) { this.subtotal15 = subtotal15 != null ? subtotal15 : BigDecimal.ZERO; }

	public BigDecimal getSubtotal0() { return subtotal0; }
	public void setSubtotal0(BigDecimal subtotal0) { this.subtotal0 = subtotal0 != null ? subtotal0 : BigDecimal.ZERO; }

	public BigDecimal getTotalDescuento() { return totalDescuento; }
	public void setTotalDescuento(BigDecimal totalDescuento) { this.totalDescuento = totalDescuento != null ? totalDescuento : BigDecimal.ZERO; }

	public BigDecimal getValorIva15() { return valorIva15; }
	public void setValorIva15(BigDecimal valorIva15) { this.valorIva15 = valorIva15 != null ? valorIva15 : BigDecimal.ZERO; }

	public BigDecimal getTotalFactura() { return totalFactura; }
	public void setTotalFactura(BigDecimal totalFactura) { this.totalFactura = totalFactura != null ? totalFactura : BigDecimal.ZERO; }

	public String getEstadoFactura() { return estadoFactura; }
	public void setEstadoFactura(String estadoFactura) { this.estadoFactura = estadoFactura; }

	public String getClaveAccesoSri() { return claveAccesoSri; }
	public void setClaveAccesoSri(String claveAccesoSri) { this.claveAccesoSri = claveAccesoSri; }

	public String getNumeroAutorizacionSri() { return numeroAutorizacionSri; }
	public void setNumeroAutorizacionSri(String numeroAutorizacionSri) { this.numeroAutorizacionSri = numeroAutorizacionSri; }

	public String getXmlAutorizadoUrl() { return xmlAutorizadoUrl; }
	public void setXmlAutorizadoUrl(String xmlAutorizadoUrl) { this.xmlAutorizadoUrl = xmlAutorizadoUrl; }

	public String getUsuarioEmisor() { return usuarioEmisor; }
	public void setUsuarioEmisor(String usuarioEmisor) { this.usuarioEmisor = usuarioEmisor; }

	public String getObservaciones() { return observaciones; }
	public void setObservaciones(String observaciones) { this.observaciones = observaciones; }

	public String getNumeroComprobanteTransferencia() { return numeroComprobanteTransferencia; }
	public void setNumeroComprobanteTransferencia(String numeroComprobanteTransferencia) { this.numeroComprobanteTransferencia = numeroComprobanteTransferencia; }

	public String getBancoOrigenTransferencia() { return bancoOrigenTransferencia; }
	public void setBancoOrigenTransferencia(String bancoOrigenTransferencia) { this.bancoOrigenTransferencia = bancoOrigenTransferencia; }
	public BigDecimal getMontoTransferencia() { return montoTransferencia; }
	public void setMontoTransferencia(BigDecimal montoTransferencia) { this.montoTransferencia = montoTransferencia; }
	public String getCondicionPago() { return condicionPago; }
	public void setCondicionPago(String condicionPago) { this.condicionPago = condicionPago; }
	public Integer getDiasCredito() { return diasCredito; }
	public void setDiasCredito(Integer diasCredito) { this.diasCredito = diasCredito; }
	public java.time.LocalDate getFechaVencimiento() { return fechaVencimiento; }
	public void setFechaVencimiento(java.time.LocalDate fechaVencimiento) { this.fechaVencimiento = fechaVencimiento; }
	public BigDecimal getMontoPagado() { return montoPagado; }
	public void setMontoPagado(BigDecimal montoPagado) { this.montoPagado = montoPagado; }
	public BigDecimal getSaldoPendiente() { return saldoPendiente; }
	public void setSaldoPendiente(BigDecimal saldoPendiente) { this.saldoPendiente = saldoPendiente; }
	public String getEstadoPago() { return estadoPago; }
	public void setEstadoPago(String estadoPago) { this.estadoPago = estadoPago; }
	public String getSeriesImeisVendidos() { return seriesImeisVendidos; }
	public void setSeriesImeisVendidos(String seriesImeisVendidos) { this.seriesImeisVendidos = seriesImeisVendidos; }
	public Integer getPlazoMeses() { return plazoMeses; }
	public void setPlazoMeses(Integer plazoMeses) { this.plazoMeses = plazoMeses; }
	public Integer getNumeroCuotas() { return numeroCuotas; }
	public void setNumeroCuotas(Integer numeroCuotas) { this.numeroCuotas = numeroCuotas; }
	public BigDecimal getPorcentajeInteres() { return porcentajeInteres; }
	public void setPorcentajeInteres(BigDecimal porcentajeInteres) { this.porcentajeInteres = porcentajeInteres; }
	public BigDecimal getValorInteresTotal() { return valorInteresTotal; }
	public void setValorInteresTotal(BigDecimal valorInteresTotal) { this.valorInteresTotal = valorInteresTotal; }
	public BigDecimal getTotalConInteres() { return totalConInteres; }
	public void setTotalConInteres(BigDecimal totalConInteres) { this.totalConInteres = totalConInteres; }
	public BigDecimal getValorCuotaMensual() { return valorCuotaMensual; }
	public void setValorCuotaMensual(BigDecimal valorCuotaMensual) { this.valorCuotaMensual = valorCuotaMensual; }
	public BigDecimal getMontoConIntereses() { return montoConIntereses; }
	public void setMontoConIntereses(BigDecimal montoConIntereses) { this.montoConIntereses = montoConIntereses; }

	public List<FacturaDetalle> getDetalles() { return detalles; }
	public void setDetalles(List<FacturaDetalle> detalles) { this.detalles = detalles != null ? detalles : new ArrayList<>(); }

	public void addDetalle(FacturaDetalle detalle) {
		detalle.setFactura(this);
		this.detalles.add(detalle);
	}

	public String getNumeroFacturaFormateado() {
		return establecimiento + "-" + puntoEmision + "-" + secuencial;
	}
}
