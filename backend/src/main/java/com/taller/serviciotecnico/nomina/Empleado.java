package com.taller.serviciotecnico.nomina;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "nomina_empleados", uniqueConstraints = @UniqueConstraint(name = "uk_empleados_cedula", columnNames = "cedula"))
public class Empleado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cedula", nullable = false, length = 20, unique = true)
    private String cedula;

    @Column(name = "nombres_apellidos", nullable = false, length = 200)
    private String nombresApellidos;

    @Column(name = "cargo", length = 150)
    private String cargo;

    @Column(name = "fecha_ingreso")
    private LocalDate fechaIngreso;

    @Column(name = "sueldo_base", precision = 14, scale = 2)
    private BigDecimal sueldoBase;

    @Column(name = "acumula_decimos", nullable = false)
    private Boolean acumulaDecimos = true;

    @Column(name = "acumula_fondos_reserva", nullable = false)
    private Boolean acumulaFondosReserva = false;

    @Column(name = "activo", nullable = false)
    private Boolean activo = true;

    @Column(name = "fecha_creacion")
    private LocalDateTime fechaCreacion;

    public Empleado() {}

    public Empleado(String cedula, String nombresApellidos, String cargo, LocalDate fechaIngreso,
                    BigDecimal sueldoBase, Boolean acumulaDecimos, Boolean acumulaFondosReserva, Boolean activo) {
        this.cedula = cedula;
        this.nombresApellidos = nombresApellidos;
        this.cargo = cargo;
        this.fechaIngreso = fechaIngreso;
        this.sueldoBase = sueldoBase;
        this.acumulaDecimos = acumulaDecimos != null ? acumulaDecimos : true;
        this.acumulaFondosReserva = acumulaFondosReserva != null ? acumulaFondosReserva : false;
        this.activo = activo != null ? activo : true;
        this.fechaCreacion = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCedula() { return cedula; }
    public void setCedula(String cedula) { this.cedula = cedula; }
    public String getNombresApellidos() { return nombresApellidos; }
    public void setNombresApellidos(String nombresApellidos) { this.nombresApellidos = nombresApellidos; }
    public String getCargo() { return cargo; }
    public void setCargo(String cargo) { this.cargo = cargo; }
    public LocalDate getFechaIngreso() { return fechaIngreso; }
    public void setFechaIngreso(LocalDate fechaIngreso) { this.fechaIngreso = fechaIngreso; }
    public BigDecimal getSueldoBase() { return sueldoBase; }
    public void setSueldoBase(BigDecimal sueldoBase) { this.sueldoBase = sueldoBase; }
    public Boolean getAcumulaDecimos() { return acumulaDecimos; }
    public void setAcumulaDecimos(Boolean acumulaDecimos) { this.acumulaDecimos = acumulaDecimos; }
    public Boolean getAcumulaFondosReserva() { return acumulaFondosReserva; }
    public void setAcumulaFondosReserva(Boolean acumulaFondosReserva) { this.acumulaFondosReserva = acumulaFondosReserva; }
    public Boolean getActivo() { return activo; }
    public void setActivo(Boolean activo) { this.activo = activo; }
    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public void setFechaCreacion(LocalDateTime fechaCreacion) { this.fechaCreacion = fechaCreacion; }
}
