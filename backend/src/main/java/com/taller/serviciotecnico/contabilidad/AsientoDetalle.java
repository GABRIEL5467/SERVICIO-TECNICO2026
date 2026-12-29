package com.taller.serviciotecnico.contabilidad;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "asiento_detalles")
public class AsientoDetalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "asiento_id", nullable = false)
    private AsientoContable asiento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cuenta_id", nullable = false)
    private CuentaContable cuenta;

    @Column(name = "debe", precision = 14, scale = 2)
    private BigDecimal debe = BigDecimal.ZERO;

    @Column(name = "haber", precision = 14, scale = 2)
    private BigDecimal haber = BigDecimal.ZERO;

    @Column(name = "detalle", length = 300)
    private String detalle;

    public AsientoDetalle() {}

    public AsientoDetalle(AsientoContable asiento, CuentaContable cuenta, BigDecimal debe, BigDecimal haber, String detalle) {
        this.asiento = asiento;
        this.cuenta = cuenta;
        this.debe = debe != null ? debe : BigDecimal.ZERO;
        this.haber = haber != null ? haber : BigDecimal.ZERO;
        this.detalle = detalle;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AsientoContable getAsiento() { return asiento; }
    public void setAsiento(AsientoContable asiento) { this.asiento = asiento; }
    public CuentaContable getCuenta() { return cuenta; }
    public void setCuenta(CuentaContable cuenta) { this.cuenta = cuenta; }
    public BigDecimal getDebe() { return debe != null ? debe : BigDecimal.ZERO; }
    public void setDebe(BigDecimal debe) { this.debe = debe; }
    public BigDecimal getHaber() { return haber != null ? haber : BigDecimal.ZERO; }
    public void setHaber(BigDecimal haber) { this.haber = haber; }
    public String getDetalle() { return detalle; }
    public void setDetalle(String detalle) { this.detalle = detalle; }
}
