package com.taller.serviciotecnico.contabilidad;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "asientos_contables", uniqueConstraints = @UniqueConstraint(name = "uk_asientos_numero", columnNames = "numero_asiento"))
public class AsientoContable {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "numero_asiento", nullable = false, length = 40)
    private String numeroAsiento;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;

    @Column(name = "glosa", length = 500)
    private String glosa;

    @Column(name = "origen_tipo", length = 40)
    private String origenTipo;

    @Column(name = "origen_id")
    private Long origenId;

    @Column(name = "total_debe", precision = 14, scale = 2)
    private BigDecimal totalDebe = BigDecimal.ZERO;

    @Column(name = "total_haber", precision = 14, scale = 2)
    private BigDecimal totalHaber = BigDecimal.ZERO;

    @OneToMany(mappedBy = "asiento", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AsientoDetalle> detalles = new ArrayList<>();

    public AsientoContable() {}

    public AsientoContable(String numeroAsiento, LocalDateTime fecha, String glosa, String origenTipo, Long origenId) {
        this.numeroAsiento = numeroAsiento;
        this.fecha = fecha;
        this.glosa = glosa;
        this.origenTipo = origenTipo;
        this.origenId = origenId;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNumeroAsiento() { return numeroAsiento; }
    public void setNumeroAsiento(String numeroAsiento) { this.numeroAsiento = numeroAsiento; }
    public LocalDateTime getFecha() { return fecha; }
    public void setFecha(LocalDateTime fecha) { this.fecha = fecha; }
    public String getGlosa() { return glosa; }
    public void setGlosa(String glosa) { this.glosa = glosa; }
    public String getOrigenTipo() { return origenTipo; }
    public void setOrigenTipo(String origenTipo) { this.origenTipo = origenTipo; }
    public Long getOrigenId() { return origenId; }
    public void setOrigenId(Long origenId) { this.origenId = origenId; }
    public BigDecimal getTotalDebe() { return totalDebe != null ? totalDebe : BigDecimal.ZERO; }
    public void setTotalDebe(BigDecimal totalDebe) { this.totalDebe = totalDebe; }
    public BigDecimal getTotalHaber() { return totalHaber != null ? totalHaber : BigDecimal.ZERO; }
    public void setTotalHaber(BigDecimal totalHaber) { this.totalHaber = totalHaber; }
    public List<AsientoDetalle> getDetalles() { return detalles; }
    public void setDetalles(List<AsientoDetalle> detalles) { this.detalles = detalles; }
}
