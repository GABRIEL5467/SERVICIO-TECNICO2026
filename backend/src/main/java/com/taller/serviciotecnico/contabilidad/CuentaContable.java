package com.taller.serviciotecnico.contabilidad;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "plan_cuentas", uniqueConstraints = @jakarta.persistence.UniqueConstraint(name = "uk_plan_cuentas_codigo", columnNames = "codigo"))
public class CuentaContable {
    @jakarta.persistence.Id
    @jakarta.persistence.GeneratedValue(strategy = jakarta.persistence.GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false, length = 60)
    private String codigo;

    @Column(name = "nombre", nullable = false, length = 200)
    private String nombre;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo;

    @Column(name = "naturaleza", length = 20)
    private String naturaleza;

    @Column(name = "es_grupo", nullable = false)
    private Boolean esGrupo = false;

    @Column(name = "es_base", nullable = false)
    private Boolean esBase = false;

    @Column(name = "activa", nullable = false)
    private Boolean activa = true;

    public CuentaContable() {}

    public CuentaContable(String codigo, String nombre, String tipo, String naturaleza, Boolean esGrupo, Boolean esBase, Boolean activa) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.tipo = tipo;
        this.naturaleza = naturaleza;
        this.esGrupo = esGrupo;
        this.esBase = esBase;
        this.activa = activa;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getNaturaleza() { return naturaleza; }
    public void setNaturaleza(String naturaleza) { this.naturaleza = naturaleza; }
    public Boolean getEsGrupo() { return esGrupo; }
    public void setEsGrupo(Boolean esGrupo) { this.esGrupo = esGrupo; }
    public Boolean getEsBase() { return esBase; }
    public void setEsBase(Boolean esBase) { this.esBase = esBase; }
    public Boolean getActiva() { return activa; }
    public void setActiva(Boolean activa) { this.activa = activa; }
}
