package com.taller.serviciotecnico.contabilidad;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "periodos_contables", uniqueConstraints = @UniqueConstraint(name = "uk_periodos_contables_periodo", columnNames = "periodo"))
public class PeriodoContable {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "periodo", nullable = false, length = 10)
    private String periodo;

    @Column(name = "estado", nullable = false, length = 15)
    private String estado = "ABIERTO";

    @Column(name = "fecha_cierre")
    private LocalDateTime fechaCierre;

    @Column(name = "usuario_cierre", length = 100)
    private String usuarioCierre;

    @Column(name = "observacion", length = 500)
    private String observacion;

    public PeriodoContable() {}
    public PeriodoContable(String periodo) { this.periodo = periodo; this.estado = "ABIERTO"; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPeriodo() { return periodo; }
    public void setPeriodo(String periodo) { this.periodo = periodo; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public LocalDateTime getFechaCierre() { return fechaCierre; }
    public void setFechaCierre(LocalDateTime fechaCierre) { this.fechaCierre = fechaCierre; }
    public String getUsuarioCierre() { return usuarioCierre; }
    public void setUsuarioCierre(String usuarioCierre) { this.usuarioCierre = usuarioCierre; }
    public String getObservacion() { return observacion; }
    public void setObservacion(String observacion) { this.observacion = observacion; }
}
