package com.taller.serviciotecnico.ventas.notascredito.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.taller.serviciotecnico.model.Factura;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "notas_credito", uniqueConstraints = @UniqueConstraint(name = "uk_nota_credito_numero", columnNames = "numero_nota_credito"))
public class NotaCredito {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_nota_credito", nullable = false, length = 30)
    private String numeroNotaCredito;

    @Column(name = "establecimiento", nullable = false, length = 3)
    private String establecimiento = "001";

    @Column(name = "punto_emision", nullable = false, length = 3)
    private String puntoEmision = "001";

    @Column(name = "secuencial", nullable = false, length = 9)
    private String secuencial = "000000001";

    @Column(name = "clave_acceso_sri", length = 100)
    private String claveAccesoSri;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factura_modificada_id", nullable = false)
    private Factura facturaModificada;

    @Column(name = "motivo", length = 200, nullable = false)
    private String motivo;

    @Column(name = "subtotal15", precision = 14, scale = 2, nullable = false)
    private BigDecimal subtotal15 = BigDecimal.ZERO;

    @Column(name = "subtotal0", precision = 14, scale = 2, nullable = false)
    private BigDecimal subtotal0 = BigDecimal.ZERO;

    @Column(name = "valor_iva15", precision = 14, scale = 2, nullable = false)
    private BigDecimal valorIva15 = BigDecimal.ZERO;

    @Column(name = "total", precision = 14, scale = 2, nullable = false)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(name = "reingresa_inventario", nullable = false)
    private Boolean reingresaInventario = true;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado = "AUTORIZADA";

    @Column(name = "usuario_emision", length = 100)
    private String usuarioEmision;

    @Column(name = "numero_autorizacion_sri", length = 50)
    private String numeroAutorizacionSri;

    @OneToMany(mappedBy = "notaCredito", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<NotaCreditoItem> items = new ArrayList<>();

    public NotaCredito() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNumeroNotaCredito() { return numeroNotaCredito; }
    public void setNumeroNotaCredito(String numeroNotaCredito) { this.numeroNotaCredito = numeroNotaCredito; }

    public String getEstablecimiento() { return establecimiento; }
    public void setEstablecimiento(String establecimiento) { this.establecimiento = establecimiento; }

    public String getPuntoEmision() { return puntoEmision; }
    public void setPuntoEmision(String puntoEmision) { this.puntoEmision = puntoEmision; }

    public String getSecuencial() { return secuencial; }
    public void setSecuencial(String secuencial) { this.secuencial = secuencial; }

    public String getClaveAccesoSri() { return claveAccesoSri; }
    public void setClaveAccesoSri(String claveAccesoSri) { this.claveAccesoSri = claveAccesoSri; }

    public LocalDateTime getFechaEmision() { return fechaEmision; }
    public void setFechaEmision(LocalDateTime fechaEmision) { this.fechaEmision = fechaEmision; }

    @JsonIgnore
    public Factura getFacturaModificada() { return facturaModificada; }
    public void setFacturaModificada(Factura facturaModificada) { this.facturaModificada = facturaModificada; }

    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }

    public BigDecimal getSubtotal15() { return subtotal15; }
    public void setSubtotal15(BigDecimal subtotal15) { this.subtotal15 = subtotal15 != null ? subtotal15 : BigDecimal.ZERO; }

    public BigDecimal getSubtotal0() { return subtotal0; }
    public void setSubtotal0(BigDecimal subtotal0) { this.subtotal0 = subtotal0 != null ? subtotal0 : BigDecimal.ZERO; }

    public BigDecimal getValorIva15() { return valorIva15; }
    public void setValorIva15(BigDecimal valorIva15) { this.valorIva15 = valorIva15 != null ? valorIva15 : BigDecimal.ZERO; }

    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total != null ? total : BigDecimal.ZERO; }

    public Boolean getReingresaInventario() { return reingresaInventario; }
    public void setReingresaInventario(Boolean reingresaInventario) { this.reingresaInventario = reingresaInventario != null ? reingresaInventario : false; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getUsuarioEmision() { return usuarioEmision; }
    public void setUsuarioEmision(String usuarioEmision) { this.usuarioEmision = usuarioEmision; }

    public String getNumeroAutorizacionSri() { return numeroAutorizacionSri; }
    public void setNumeroAutorizacionSri(String numeroAutorizacionSri) { this.numeroAutorizacionSri = numeroAutorizacionSri; }

    public List<NotaCreditoItem> getItems() { return items != null ? items : new ArrayList<>(); }
    public void setItems(List<NotaCreditoItem> items) { this.items = items != null ? items : new ArrayList<>(); }

    public void addItem(NotaCreditoItem item) {
        item.setNotaCredito(this);
        this.items.add(item);
    }

    public String getNumeroFormateado() {
        return (establecimiento != null ? establecimiento : "001") + "-"
                + (puntoEmision != null ? puntoEmision : "001") + "-"
                + (secuencial != null ? secuencial : "000000001");
    }
}
