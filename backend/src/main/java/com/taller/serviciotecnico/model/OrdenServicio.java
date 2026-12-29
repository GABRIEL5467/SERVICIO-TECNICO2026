package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ordenes_servicio")
public class OrdenServicio {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 200)
	@Column(name = "cliente", nullable = false, length = 200)
	private String cliente;

	@Size(max = 50)
	@Column(name = "cliente_telefono", length = 50)
	private String clienteTelefono;

	@Size(max = 20)
	@Column(name = "cliente_cedula", length = 20)
	private String clienteCedula;

	@Size(max = 150)
	@Column(name = "cliente_email", length = 150)
	private String clienteEmail;

	@Size(max = 300)
	@Column(name = "cliente_direccion", length = 300)
	private String clienteDireccion;

	@NotBlank
	@Size(max = 1000)
	@Column(name = "descripcion", nullable = false, length = 1000)
	private String descripcion;

	@Size(max = 50)
	@Column(name = "equipo_tipo", length = 50)
	private String equipoTipo;

	@Size(max = 100)
	@Column(name = "equipo_marca", length = 100)
	private String equipoMarca;

	@Size(max = 100)
	@Column(name = "equipo_modelo", length = 100)
	private String equipoModelo;

	@Size(max = 100)
	@Column(name = "equipo_numero_serie", length = 100)
	private String equipoNumeroSerie;

	@Size(max = 300)
	@Column(name = "equipo_accesorios", length = 300)
	private String equipoAccesorios;

	@Size(max = 200)
	@Column(name = "equipo_estado_fisico", length = 200)
	private String equipoEstadoFisico;

	@Column(name = "chk_enciende", nullable = false)
	private boolean chkEnciende = false;

	@Column(name = "chk_pantalla_intacta", nullable = false)
	private boolean chkPantallaIntacta = false;

	@Column(name = "chk_carcasa_sin_golpes", nullable = false)
	private boolean chkCarcasaSinGolpes = false;

	@Column(name = "chk_tornillos_completos", nullable = false)
	private boolean chkTornillosCompletos = false;

	@Column(name = "chk_cliente_respaldo", nullable = false)
	private boolean chkClienteRespaldo = false;

	@NotNull
	@Enumerated(EnumType.STRING)
	@Column(name = "estado", nullable = false, length = 20)
	private EstadoOrden estado = EstadoOrden.INGRESADA;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "usuario_id", nullable = false)
	private Usuario usuario;

	@Column(name = "fecha_creacion")
	private LocalDateTime fechaCreacion;

	@Column(name = "fecha_actualizacion")
	private LocalDateTime fechaActualizacion;

	@Column(name = "observaciones", length = 1000)
	private String observaciones;

	@Column(name = "fecha_ultimo_recordatorio_mantenimiento")
	private LocalDateTime fechaUltimoRecordatorioMantenimiento;

	@Column(name = "recordatorio_mantenimiento_descartado")
	private Boolean recordatorioMantenimientoDescartado = false;

	@OneToMany(mappedBy = "orden", cascade = jakarta.persistence.CascadeType.ALL, orphanRemoval = true)
	private List<OrdenRepuesto> ordenRepuestos = new ArrayList<>();

	public OrdenServicio() {
	}

	public OrdenServicio(String cliente, String descripcion, Usuario usuario) {
		this.cliente = cliente;
		this.descripcion = descripcion;
		this.usuario = usuario;
		this.estado = EstadoOrden.INGRESADA;
		this.ordenRepuestos = new ArrayList<>();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getCliente() {
		return cliente;
	}

	public void setCliente(String cliente) {
		this.cliente = cliente;
	}

	public String getClienteTelefono() {
		return clienteTelefono;
	}

	public void setClienteTelefono(String clienteTelefono) {
		this.clienteTelefono = clienteTelefono;
	}

	public String getClienteCedula() {
		return clienteCedula;
	}

	public void setClienteCedula(String clienteCedula) {
		this.clienteCedula = clienteCedula;
	}

	public String getClienteEmail() {
		return clienteEmail;
	}

	public void setClienteEmail(String clienteEmail) {
		this.clienteEmail = clienteEmail;
	}

	public String getClienteDireccion() {
		return clienteDireccion;
	}

	public void setClienteDireccion(String clienteDireccion) {
		this.clienteDireccion = clienteDireccion;
	}

	public String getDescripcion() {
		return descripcion;
	}

	public void setDescripcion(String descripcion) {
		this.descripcion = descripcion;
	}

	public String getEquipoTipo() {
		return equipoTipo;
	}

	public void setEquipoTipo(String equipoTipo) {
		this.equipoTipo = equipoTipo;
	}

	public String getEquipoMarca() {
		return equipoMarca;
	}

	public void setEquipoMarca(String equipoMarca) {
		this.equipoMarca = equipoMarca;
	}

	public String getEquipoModelo() {
		return equipoModelo;
	}

	public void setEquipoModelo(String equipoModelo) {
		this.equipoModelo = equipoModelo;
	}

	public String getEquipoNumeroSerie() {
		return equipoNumeroSerie;
	}

	public void setEquipoNumeroSerie(String equipoNumeroSerie) {
		this.equipoNumeroSerie = equipoNumeroSerie;
	}

	public String getEquipoAccesorios() {
		return equipoAccesorios;
	}

	public void setEquipoAccesorios(String equipoAccesorios) {
		this.equipoAccesorios = equipoAccesorios;
	}

	public String getEquipoEstadoFisico() {
		return equipoEstadoFisico;
	}

	public void setEquipoEstadoFisico(String equipoEstadoFisico) {
		this.equipoEstadoFisico = equipoEstadoFisico;
	}

	public boolean isChkEnciende() {
		return chkEnciende;
	}

	public void setChkEnciende(boolean chkEnciende) {
		this.chkEnciende = chkEnciende;
	}

	public boolean isChkPantallaIntacta() {
		return chkPantallaIntacta;
	}

	public void setChkPantallaIntacta(boolean chkPantallaIntacta) {
		this.chkPantallaIntacta = chkPantallaIntacta;
	}

	public boolean isChkCarcasaSinGolpes() {
		return chkCarcasaSinGolpes;
	}

	public void setChkCarcasaSinGolpes(boolean chkCarcasaSinGolpes) {
		this.chkCarcasaSinGolpes = chkCarcasaSinGolpes;
	}

	public boolean isChkTornillosCompletos() {
		return chkTornillosCompletos;
	}

	public void setChkTornillosCompletos(boolean chkTornillosCompletos) {
		this.chkTornillosCompletos = chkTornillosCompletos;
	}

	public boolean isChkClienteRespaldo() {
		return chkClienteRespaldo;
	}

	public void setChkClienteRespaldo(boolean chkClienteRespaldo) {
		this.chkClienteRespaldo = chkClienteRespaldo;
	}

	public EstadoOrden getEstado() {
		return estado;
	}

	public void setEstado(EstadoOrden estado) {
		this.estado = estado;
	}

	public Usuario getUsuario() {
		return usuario;
	}

	public void setUsuario(Usuario usuario) {
		this.usuario = usuario;
	}

	public LocalDateTime getFechaCreacion() {
		return fechaCreacion;
	}

	public void setFechaCreacion(LocalDateTime fechaCreacion) {
		this.fechaCreacion = fechaCreacion;
	}

	public LocalDateTime getFechaActualizacion() {
		return fechaActualizacion;
	}

	public void setFechaActualizacion(LocalDateTime fechaActualizacion) {
		this.fechaActualizacion = fechaActualizacion;
	}

	public String getObservaciones() {
		return observaciones;
	}

	public void setObservaciones(String observaciones) {
		this.observaciones = observaciones;
	}

	public List<OrdenRepuesto> getOrdenRepuestos() {
		return ordenRepuestos;
	}

	public void setOrdenRepuestos(List<OrdenRepuesto> ordenRepuestos) {
		this.ordenRepuestos = ordenRepuestos;
	}

	public LocalDateTime getFechaUltimoRecordatorioMantenimiento() {
		return fechaUltimoRecordatorioMantenimiento;
	}

	public void setFechaUltimoRecordatorioMantenimiento(LocalDateTime fechaUltimoRecordatorioMantenimiento) {
		this.fechaUltimoRecordatorioMantenimiento = fechaUltimoRecordatorioMantenimiento;
	}

	public Boolean getRecordatorioMantenimientoDescartado() {
		return recordatorioMantenimientoDescartado;
	}

	public void setRecordatorioMantenimientoDescartado(Boolean recordatorioMantenimientoDescartado) {
		this.recordatorioMantenimientoDescartado = recordatorioMantenimientoDescartado;
	}
}
