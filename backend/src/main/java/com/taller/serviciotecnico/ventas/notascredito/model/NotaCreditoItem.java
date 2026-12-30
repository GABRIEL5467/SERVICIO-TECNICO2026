package com.taller.serviciotecnico.ventas.notascredito.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "nota_credito_items")
public class NotaCreditoItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "nota_credito_id", nullable = false)
    private NotaCredito notaCredito;

    @Column(name = "producto_id")
    private Long productoId;

    @Column(name = "codigo_producto", length = 50)
    private String codigoProducto;

    @Column(name = "descripcion", length = 200, nullable = false)
    private String descripcion;

    @Column(name = "cantidad", nullable = false)
    private Integer cantidad;

    @Column(name = "precio_unitario", precision = 14, scale = 4, nullable = false)
    private BigDecimal precioUnitario = BigDecimal.ZERO;

    @Column(name = "tarifa_iva", precision = 5, scale = 2, nullable = false)
    private BigDecimal tarifaIva = new BigDecimal("15.00");

    @Column(name = "subtotal", precision = 14, scale = 2, nullable = false)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(name = "series_imeis_devueltos", columnDefinition = "TEXT")
    private String seriesImeisDevueltos;

    public NotaCreditoItem() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    @JsonIgnore
    public NotaCredito getNotaCredito() { return notaCredito; }
    public void setNotaCredito(NotaCredito notaCredito) { this.notaCredito = notaCredito; }

    public Long getProductoId() { return productoId; }
    public void setProductoId(Long productoId) { this.productoId = productoId; }

    public String getCodigoProducto() { return codigoProducto; }
    public void setCodigoProducto(String codigoProducto) { this.codigoProducto = codigoProducto; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public Integer getCantidad() { return cantidad; }
    public void setCantidad(Integer cantidad) { this.cantidad = cantidad; }

    public BigDecimal getPrecioUnitario() { return precioUnitario; }
    public void setPrecioUnitario(BigDecimal precioUnitario) { this.precioUnitario = precioUnitario != null ? precioUnitario : BigDecimal.ZERO; }

    public BigDecimal getTarifaIva() { return tarifaIva; }
    public void setTarifaIva(BigDecimal tarifaIva) { this.tarifaIva = tarifaIva != null ? tarifaIva : new BigDecimal("15.00"); }

    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal != null ? subtotal : BigDecimal.ZERO; }

    public String getSeriesImeisDevueltos() { return seriesImeisDevueltos; }
    public void setSeriesImeisDevueltos(String seriesImeisDevueltos) { this.seriesImeisDevueltos = seriesImeisDevueltos; }

    public BigDecimal getValorIva() {
        return subtotal.multiply(tarifaIva.divide(new BigDecimal("100"), 10, java.math.RoundingMode.HALF_UP))
                .setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
