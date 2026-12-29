package com.taller.serviciotecnico.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "cuotas_credito")
public class CuotaCredito {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "factura_id", nullable = false)
    private Factura factura;

    @Column(name = "numero_cuota", nullable = false)
    private Integer numeroCuota;

    @Column(name = "fecha_vencimiento", nullable = false)
    private LocalDate fechaVencimiento;

    @Column(name = "valor_capital", precision = 12, scale = 2)
    private BigDecimal valorCapital = BigDecimal.ZERO;

    @Column(name = "valor_interes", precision = 12, scale = 2)
    private BigDecimal valorInteres = BigDecimal.ZERO;

    @Column(name = "valor_cuota_total", precision = 12, scale = 2)
    private BigDecimal valorCuotaTotal = BigDecimal.ZERO;

    @Column(name = "monto_pagado", precision = 12, scale = 2)
    private BigDecimal montoPagado = BigDecimal.ZERO;

    @Column(name = "saldo_cuota", precision = 12, scale = 2)
    private BigDecimal saldoCuota = BigDecimal.ZERO;

    @Column(name = "estado_cuota", length = 20)
    private String estadoCuota = "PENDIENTE";

    public CuotaCredito() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Factura getFactura() { return factura; }
    public void setFactura(Factura factura) { this.factura = factura; }
    public Integer getNumeroCuota() { return numeroCuota; }
    public void setNumeroCuota(Integer numeroCuota) { this.numeroCuota = numeroCuota; }
    public LocalDate getFechaVencimiento() { return fechaVencimiento; }
    public void setFechaVencimiento(LocalDate fechaVencimiento) { this.fechaVencimiento = fechaVencimiento; }
    public BigDecimal getValorCapital() { return valorCapital; }
    public void setValorCapital(BigDecimal valorCapital) { this.valorCapital = valorCapital; }
    public BigDecimal getValorInteres() { return valorInteres; }
    public void setValorInteres(BigDecimal valorInteres) { this.valorInteres = valorInteres; }
    public BigDecimal getValorCuotaTotal() { return valorCuotaTotal; }
    public void setValorCuotaTotal(BigDecimal valorCuotaTotal) { this.valorCuotaTotal = valorCuotaTotal; }
    public BigDecimal getMontoPagado() { return montoPagado; }
    public void setMontoPagado(BigDecimal montoPagado) { this.montoPagado = montoPagado; }
    public BigDecimal getSaldoCuota() { return saldoCuota; }
    public void setSaldoCuota(BigDecimal saldoCuota) { this.saldoCuota = saldoCuota; }
    public String getEstadoCuota() { return estadoCuota; }
    public void setEstadoCuota(String estadoCuota) { this.estadoCuota = estadoCuota; }
}
