package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "comprobante_retencion", uniqueConstraints = @UniqueConstraint(name = "uk_comprobante_retencion_numero", columnNames = "numero_retencion"))
public class ComprobanteRetencion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_retencion", nullable = false, length = 40)
    private String numeroRetencion;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision;

    @Column(name = "tipo", nullable = false, length = 30)
    private String tipo; // EMITIDA_COMPRA / RECIBIDA_VENTA

    @Column(name = "tercero_nombre", length = 150)
    private String terceroNombre;

    @Column(name = "tercero_ruc", length = 20)
    private String terceroRuc;

    @Column(name = "documento_sustento", length = 50)
    private String documentoSustento;

    @Column(name = "base_imponible_renta", precision = 14, scale = 2)
    private BigDecimal baseImponibleRenta = BigDecimal.ZERO;

    @Column(name = "porcentaje_renta", length = 10)
    private String porcentajeRenta;

    @Column(name = "valor_renta_retenida", precision = 14, scale = 2)
    private BigDecimal valorRentaRetenida = BigDecimal.ZERO;

    @Column(name = "base_imponible_iva", precision = 14, scale = 2)
    private BigDecimal baseImponibleIva = BigDecimal.ZERO;

    @Column(name = "porcentaje_iva", length = 10)
    private String porcentajeIva;

    @Column(name = "valor_iva_retenido", precision = 14, scale = 2)
    private BigDecimal valorIvaRetenido = BigDecimal.ZERO;

    @Column(name = "total_retenido", precision = 14, scale = 2)
    private BigDecimal totalRetenido = BigDecimal.ZERO;

    @Column(name = "estado", length = 20)
    private String estado = "ACTIVO"; // ACTIVO / ANULADO

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "compra_factura_id")
    private CompraFactura compraFactura;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "factura_venta_id")
    private Factura facturaVenta;

    @Column(name = "usuario_registro", length = 150)
    private String usuarioRegistro;

    @Column(name = "fecha_registro", nullable = false)
    private LocalDateTime fechaRegistro = LocalDateTime.now();

    public ComprobanteRetencion() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNumeroRetencion() { return numeroRetencion; }
    public void setNumeroRetencion(String numeroRetencion) { this.numeroRetencion = numeroRetencion; }
    public LocalDateTime getFechaEmision() { return fechaEmision; }
    public void setFechaEmision(LocalDateTime fechaEmision) { this.fechaEmision = fechaEmision; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getTerceroNombre() { return terceroNombre; }
    public void setTerceroNombre(String terceroNombre) { this.terceroNombre = terceroNombre; }
    public String getTerceroRuc() { return terceroRuc; }
    public void setTerceroRuc(String terceroRuc) { this.terceroRuc = terceroRuc; }
    public String getDocumentoSustento() { return documentoSustento; }
    public void setDocumentoSustento(String documentoSustento) { this.documentoSustento = documentoSustento; }
    public BigDecimal getBaseImponibleRenta() { return baseImponibleRenta != null ? baseImponibleRenta : BigDecimal.ZERO; }
    public void setBaseImponibleRenta(BigDecimal baseImponibleRenta) { this.baseImponibleRenta = baseImponibleRenta; }
    public String getPorcentajeRenta() { return porcentajeRenta; }
    public void setPorcentajeRenta(String porcentajeRenta) { this.porcentajeRenta = porcentajeRenta; }
    public BigDecimal getValorRentaRetenida() { return valorRentaRetenida != null ? valorRentaRetenida : BigDecimal.ZERO; }
    public void setValorRentaRetenida(BigDecimal valorRentaRetenida) { this.valorRentaRetenida = valorRentaRetenida; }
    public BigDecimal getBaseImponibleIva() { return baseImponibleIva != null ? baseImponibleIva : BigDecimal.ZERO; }
    public void setBaseImponibleIva(BigDecimal baseImponibleIva) { this.baseImponibleIva = baseImponibleIva; }
    public String getPorcentajeIva() { return porcentajeIva; }
    public void setPorcentajeIva(String porcentajeIva) { this.porcentajeIva = porcentajeIva; }
    public BigDecimal getValorIvaRetenido() { return valorIvaRetenido != null ? valorIvaRetenido : BigDecimal.ZERO; }
    public void setValorIvaRetenido(BigDecimal valorIvaRetenido) { this.valorIvaRetenido = valorIvaRetenido; }
    public BigDecimal getTotalRetenido() { return totalRetenido != null ? totalRetenido : BigDecimal.ZERO; }
    public void setTotalRetenido(BigDecimal totalRetenido) { this.totalRetenido = totalRetenido; }
    public String getEstado() { return estado != null ? estado : "ACTIVO"; }
    public void setEstado(String estado) { this.estado = estado; }
    public CompraFactura getCompraFactura() { return compraFactura; }
    public void setCompraFactura(CompraFactura compraFactura) { this.compraFactura = compraFactura; }
    public Factura getFacturaVenta() { return facturaVenta; }
    public void setFacturaVenta(Factura facturaVenta) { this.facturaVenta = facturaVenta; }
    public String getUsuarioRegistro() { return usuarioRegistro; }
    public void setUsuarioRegistro(String usuarioRegistro) { this.usuarioRegistro = usuarioRegistro; }
    public LocalDateTime getFechaRegistro() { return fechaRegistro; }
    public void setFechaRegistro(LocalDateTime fechaRegistro) { this.fechaRegistro = fechaRegistro; }
}
