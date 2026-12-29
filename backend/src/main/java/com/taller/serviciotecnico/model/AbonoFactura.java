package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "abonos_factura")
public class AbonoFactura {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "factura_id", nullable = false)
    private Factura factura;

    @Column(name = "fecha_abono", nullable = false)
    private LocalDateTime fechaAbono = LocalDateTime.now();

    @Column(name = "monto_abono", precision = 12, scale = 2, nullable = false)
    private BigDecimal montoAbono;

    @Column(name = "forma_pago_sri", length = 5)
    private String formaPagoSri;

    @Column(name = "numero_comprobante", length = 100)
    private String numeroComprobante;

    @Column(name = "banco", length = 100)
    private String banco;

    @Column(name = "usuario_registro", length = 100)
    private String usuarioRegistro;

    @Column(name = "observacion", length = 300)
    private String observacion;

    public AbonoFactura() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Factura getFactura() { return factura; }
    public void setFactura(Factura factura) { this.factura = factura; }
    public LocalDateTime getFechaAbono() { return fechaAbono; }
    public void setFechaAbono(LocalDateTime fechaAbono) { this.fechaAbono = fechaAbono; }
    public BigDecimal getMontoAbono() { return montoAbono; }
    public void setMontoAbono(BigDecimal montoAbono) { this.montoAbono = montoAbono; }
    public String getFormaPagoSri() { return formaPagoSri; }
    public void setFormaPagoSri(String formaPagoSri) { this.formaPagoSri = formaPagoSri; }
    public String getNumeroComprobante() { return numeroComprobante; }
    public void setNumeroComprobante(String numeroComprobante) { this.numeroComprobante = numeroComprobante; }
    public String getBanco() { return banco; }
    public void setBanco(String banco) { this.banco = banco; }
    public String getUsuarioRegistro() { return usuarioRegistro; }
    public void setUsuarioRegistro(String usuarioRegistro) { this.usuarioRegistro = usuarioRegistro; }
    public String getObservacion() { return observacion; }
    public void setObservacion(String observacion) { this.observacion = observacion; }
}
