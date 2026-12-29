package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.model.CompraFactura;
import com.taller.serviciotecnico.model.Factura;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "movimiento_tesoreria", uniqueConstraints = @UniqueConstraint(name = "uk_movimiento_tesoreria_numero", columnNames = "numero_movimiento"))
public class MovimientoTesoreria {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_movimiento", nullable = false, length = 40)
    private String numeroMovimiento;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo; // COBRO / PAGO

    @Column(name = "medio", length = 30)
    private String medio; // Transferencia / Cheque / Efectivo

    @Column(name = "tercero", length = 150)
    private String tercero;

    @Column(name = "tercero_ruc", length = 20)
    private String terceroRuc;

    @Column(name = "documento", length = 50)
    private String documento;

    @Column(name = "referencia", length = 100)
    private String referencia;

    @Column(name = "valor", precision = 14, scale = 2)
    private BigDecimal valor = BigDecimal.ZERO;

    @Column(name = "estado", length = 20)
    private String estado = "ACTIVO"; // ACTIVO / ANULADO

    @Column(name = "usuario_registro", length = 150)
    private String usuarioRegistro;

    @Column(name = "fecha_registro", nullable = false)
    private LocalDateTime fechaRegistro = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "factura_venta_id")
    private Factura facturaVenta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "compra_factura_id")
    private CompraFactura compraFactura;

    public MovimientoTesoreria() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNumeroMovimiento() { return numeroMovimiento; }
    public void setNumeroMovimiento(String numeroMovimiento) { this.numeroMovimiento = numeroMovimiento; }
    public LocalDateTime getFecha() { return fecha; }
    public void setFecha(LocalDateTime fecha) { this.fecha = fecha; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getMedio() { return medio; }
    public void setMedio(String medio) { this.medio = medio; }
    public String getTercero() { return tercero; }
    public void setTercero(String tercero) { this.tercero = tercero; }
    public String getTerceroRuc() { return terceroRuc; }
    public void setTerceroRuc(String terceroRuc) { this.terceroRuc = terceroRuc; }
    public String getDocumento() { return documento; }
    public void setDocumento(String documento) { this.documento = documento; }
    public String getReferencia() { return referencia; }
    public void setReferencia(String referencia) { this.referencia = referencia; }
    public BigDecimal getValor() { return valor != null ? valor : BigDecimal.ZERO; }
    public void setValor(BigDecimal valor) { this.valor = valor; }
    public String getEstado() { return estado != null ? estado : "ACTIVO"; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getUsuarioRegistro() { return usuarioRegistro; }
    public void setUsuarioRegistro(String usuarioRegistro) { this.usuarioRegistro = usuarioRegistro; }
    public LocalDateTime getFechaRegistro() { return fechaRegistro; }
    public void setFechaRegistro(LocalDateTime fechaRegistro) { this.fechaRegistro = fechaRegistro; }
    public Factura getFacturaVenta() { return facturaVenta; }
    public void setFacturaVenta(Factura facturaVenta) { this.facturaVenta = facturaVenta; }
    public CompraFactura getCompraFactura() { return compraFactura; }
    public void setCompraFactura(CompraFactura compraFactura) { this.compraFactura = compraFactura; }
}
