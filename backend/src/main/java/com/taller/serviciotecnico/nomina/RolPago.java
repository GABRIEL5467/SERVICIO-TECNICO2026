package com.taller.serviciotecnico.nomina;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "nomina_roles_pago", uniqueConstraints = @UniqueConstraint(name = "uk_rol_pago_periodo_empleado", columnNames = {"periodo_mes", "empleado_id"}))
public class RolPago {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "periodo_mes", nullable = false, length = 7)
    private String periodoMes;

    @Column(name = "empleado_id", nullable = false)
    private Long empleadoId;

    @Column(name = "empleado_nombre", length = 200)
    private String empleadoNombre;

    @Column(name = "empleado_cedula", length = 20)
    private String empleadoCedula;

    @Column(name = "sueldo_ganado", precision = 14, scale = 2)
    private BigDecimal sueldoGanado = BigDecimal.ZERO;

    @Column(name = "horas_extras_bonos", precision = 14, scale = 2)
    private BigDecimal horasExtrasBonos = BigDecimal.ZERO;

    @Column(name = "decimo_tercero_rol", precision = 14, scale = 2)
    private BigDecimal decimoTerceroRol = BigDecimal.ZERO;

    @Column(name = "decimo_cuarto_rol", precision = 14, scale = 2)
    private BigDecimal decimoCuartoRol = BigDecimal.ZERO;

    @Column(name = "fondos_reserva_rol", precision = 14, scale = 2)
    private BigDecimal fondosReservaRol = BigDecimal.ZERO;

    @Column(name = "total_ingresos", precision = 14, scale = 2)
    private BigDecimal totalIngresos = BigDecimal.ZERO;

    @Column(name = "aporte_personal_ieess", precision = 14, scale = 2)
    private BigDecimal aportePersonalIess = BigDecimal.ZERO;

    @Column(name = "anticipos_prestamos", precision = 14, scale = 2)
    private BigDecimal anticiposPrestamos = BigDecimal.ZERO;

    @Column(name = "total_egresos", precision = 14, scale = 2)
    private BigDecimal totalEgresos = BigDecimal.ZERO;

    @Column(name = "liquido_a_pagar", precision = 14, scale = 2)
    private BigDecimal liquidoAPagar = BigDecimal.ZERO;

    @Column(name = "aporte_patronal_ieess", precision = 14, scale = 2)
    private BigDecimal aportePatronalIess = BigDecimal.ZERO;

    @Column(name = "iece_secap", precision = 14, scale = 2)
    private BigDecimal ieceSecap = BigDecimal.ZERO;

    @Column(name = "provision_decimo_tercero", precision = 14, scale = 2)
    private BigDecimal provisionDecimoTercero = BigDecimal.ZERO;

    @Column(name = "provision_decimo_cuarto", precision = 14, scale = 2)
    private BigDecimal provisionDecimoCuarto = BigDecimal.ZERO;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado = "PROCESADO";

    @Column(name = "fecha_procesamiento")
    private java.time.LocalDateTime fechaProcesamiento;

    @Column(name = "usuario_registro", length = 150)
    private String usuarioRegistro;

    @Column(name = "asiento_contable_id")
    private Long asientoContableId;

    public RolPago() {}

    public RolPago(String periodoMes, Long empleadoId, String empleadoNombre, String empleadoCedula) {
        this.periodoMes = periodoMes;
        this.empleadoId = empleadoId;
        this.empleadoNombre = empleadoNombre;
        this.empleadoCedula = empleadoCedula;
        this.estado = "PROCESADO";
        this.fechaProcesamiento = java.time.LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPeriodoMes() { return periodoMes; }
    public void setPeriodoMes(String periodoMes) { this.periodoMes = periodoMes; }
    public Long getEmpleadoId() { return empleadoId; }
    public void setEmpleadoId(Long empleadoId) { this.empleadoId = empleadoId; }
    public String getEmpleadoNombre() { return empleadoNombre; }
    public void setEmpleadoNombre(String empleadoNombre) { this.empleadoNombre = empleadoNombre; }
    public String getEmpleadoCedula() { return empleadoCedula; }
    public void setEmpleadoCedula(String empleadoCedula) { this.empleadoCedula = empleadoCedula; }
    public BigDecimal getSueldoGanado() { return sueldoGanado != null ? sueldoGanado : BigDecimal.ZERO; }
    public void setSueldoGanado(BigDecimal sueldoGanado) { this.sueldoGanado = sueldoGanado; }
    public BigDecimal getHorasExtrasBonos() { return horasExtrasBonos != null ? horasExtrasBonos : BigDecimal.ZERO; }
    public void setHorasExtrasBonos(BigDecimal horasExtrasBonos) { this.horasExtrasBonos = horasExtrasBonos; }
    public BigDecimal getDecimoTerceroRol() { return decimoTerceroRol != null ? decimoTerceroRol : BigDecimal.ZERO; }
    public void setDecimoTerceroRol(BigDecimal decimoTerceroRol) { this.decimoTerceroRol = decimoTerceroRol; }
    public BigDecimal getDecimoCuartoRol() { return decimoCuartoRol != null ? decimoCuartoRol : BigDecimal.ZERO; }
    public void setDecimoCuartoRol(BigDecimal decimoCuartoRol) { this.decimoCuartoRol = decimoCuartoRol; }
    public BigDecimal getFondosReservaRol() { return fondosReservaRol != null ? fondosReservaRol : BigDecimal.ZERO; }
    public void setFondosReservaRol(BigDecimal fondosReservaRol) { this.fondosReservaRol = fondosReservaRol; }
    public BigDecimal getTotalIngresos() { return totalIngresos != null ? totalIngresos : BigDecimal.ZERO; }
    public void setTotalIngresos(BigDecimal totalIngresos) { this.totalIngresos = totalIngresos; }
    public BigDecimal getAportePersonalIess() { return aportePersonalIess != null ? aportePersonalIess : BigDecimal.ZERO; }
    public void setAportePersonalIess(BigDecimal aportePersonalIess) { this.aportePersonalIess = aportePersonalIess; }
    public BigDecimal getAnticiposPrestamos() { return anticiposPrestamos != null ? anticiposPrestamos : BigDecimal.ZERO; }
    public void setAnticiposPrestamos(BigDecimal anticiposPrestamos) { this.anticiposPrestamos = anticiposPrestamos; }
    public BigDecimal getTotalEgresos() { return totalEgresos != null ? totalEgresos : BigDecimal.ZERO; }
    public void setTotalEgresos(BigDecimal totalEgresos) { this.totalEgresos = totalEgresos; }
    public BigDecimal getLiquidoAPagar() { return liquidoAPagar != null ? liquidoAPagar : BigDecimal.ZERO; }
    public void setLiquidoAPagar(BigDecimal liquidoAPagar) { this.liquidoAPagar = liquidoAPagar; }
    public BigDecimal getAportePatronalIess() { return aportePatronalIess != null ? aportePatronalIess : BigDecimal.ZERO; }
    public void setAportePatronalIess(BigDecimal aportePatronalIess) { this.aportePatronalIess = aportePatronalIess; }
    public BigDecimal getIeceSecap() { return ieceSecap != null ? ieceSecap : BigDecimal.ZERO; }
    public void setIeceSecap(BigDecimal ieceSecap) { this.ieceSecap = ieceSecap; }
    public BigDecimal getProvisionDecimoTercero() { return provisionDecimoTercero != null ? provisionDecimoTercero : BigDecimal.ZERO; }
    public void setProvisionDecimoTercero(BigDecimal provisionDecimoTercero) { this.provisionDecimoTercero = provisionDecimoTercero; }
    public BigDecimal getProvisionDecimoCuarto() { return provisionDecimoCuarto != null ? provisionDecimoCuarto : BigDecimal.ZERO; }
    public void setProvisionDecimoCuarto(BigDecimal provisionDecimoCuarto) { this.provisionDecimoCuarto = provisionDecimoCuarto; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public java.time.LocalDateTime getFechaProcesamiento() { return fechaProcesamiento; }
    public void setFechaProcesamiento(java.time.LocalDateTime fechaProcesamiento) { this.fechaProcesamiento = fechaProcesamiento; }
    public String getUsuarioRegistro() { return usuarioRegistro; }
    public void setUsuarioRegistro(String usuarioRegistro) { this.usuarioRegistro = usuarioRegistro; }
    public Long getAsientoContableId() { return asientoContableId; }
    public void setAsientoContableId(Long asientoContableId) { this.asientoContableId = asientoContableId; }
}
