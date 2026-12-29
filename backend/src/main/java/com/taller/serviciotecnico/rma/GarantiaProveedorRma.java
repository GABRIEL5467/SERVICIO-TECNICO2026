package com.taller.serviciotecnico.rma;

import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.Repuesto;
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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "garantias_proveedor_rma")
public class GarantiaProveedorRma {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "codigo_rma", nullable = false, length = 20, unique = true)
	private String codigoRma;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "producto_id", nullable = false)
	private Repuesto producto;

	@Column(name = "numero_serie_imei_original", nullable = false, length = 100)
	private String numeroSerieImeiOriginal;

	@Column(name = "proveedor_nombre", length = 150)
	private String proveedorNombre;

	@Column(name = "numero_factura_compra_ref", length = 100)
	private String numeroFacturaCompraRef;

	@Column(name = "motivo_falla", length = 1000)
	private String motivoFalla;

	@Column(name = "fecha_envio_proveedor", nullable = false)
	private LocalDateTime fechaEnvioProveedor;

	@Column(name = "estado_rma", nullable = false, length = 40)
	private String estadoRma = "ENVIADO_PROVEEDOR";

	@Column(name = "resolucion_tipo", length = 40)
	private String resolucionTipo;

	@Column(name = "numero_serie_imei_nuevo", length = 100)
	private String numeroSerieImeiNuevo;

	@Column(name = "numero_nota_credito", length = 100)
	private String numeroNotaCredito;

	@Column(name = "fecha_cierre")
	private LocalDateTime fechaCierre;

	@Column(name = "observacion_cierre", length = 1000)
	private String observacionCierre;

	@Column(name = "usuario_registro", length = 150)
	private String usuarioRegistro;

	public GarantiaProveedorRma() {
	}

	@PrePersist
	public void generarCodigoRma() {
		if (this.codigoRma == null) {
			this.codigoRma = "RMA-0001";
		}
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getCodigoRma() {
		return codigoRma;
	}

	public void setCodigoRma(String codigoRma) {
		this.codigoRma = codigoRma;
	}

	public Repuesto getProducto() {
		return producto;
	}

	public void setProducto(Repuesto producto) {
		this.producto = producto;
	}

	public String getNumeroSerieImeiOriginal() {
		return numeroSerieImeiOriginal;
	}

	public void setNumeroSerieImeiOriginal(String numeroSerieImeiOriginal) {
		this.numeroSerieImeiOriginal = numeroSerieImeiOriginal;
	}

	public String getProveedorNombre() {
		return proveedorNombre;
	}

	public void setProveedorNombre(String proveedorNombre) {
		this.proveedorNombre = proveedorNombre;
	}

	public String getNumeroFacturaCompraRef() {
		return numeroFacturaCompraRef;
	}

	public void setNumeroFacturaCompraRef(String numeroFacturaCompraRef) {
		this.numeroFacturaCompraRef = numeroFacturaCompraRef;
	}

	public String getMotivoFalla() {
		return motivoFalla;
	}

	public void setMotivoFalla(String motivoFalla) {
		this.motivoFalla = motivoFalla;
	}

	public LocalDateTime getFechaEnvioProveedor() {
		return fechaEnvioProveedor;
	}

	public void setFechaEnvioProveedor(LocalDateTime fechaEnvioProveedor) {
		this.fechaEnvioProveedor = fechaEnvioProveedor;
	}

	public String getEstadoRma() {
		return estadoRma;
	}

	public void setEstadoRma(String estadoRma) {
		this.estadoRma = estadoRma;
	}

	public String getResolucionTipo() {
		return resolucionTipo;
	}

	public void setResolucionTipo(String resolucionTipo) {
		this.resolucionTipo = resolucionTipo;
	}

	public String getNumeroSerieImeiNuevo() {
		return numeroSerieImeiNuevo;
	}

	public void setNumeroSerieImeiNuevo(String numeroSerieImeiNuevo) {
		this.numeroSerieImeiNuevo = numeroSerieImeiNuevo;
	}

	public String getNumeroNotaCredito() {
		return numeroNotaCredito;
	}

	public void setNumeroNotaCredito(String numeroNotaCredito) {
		this.numeroNotaCredito = numeroNotaCredito;
	}

	public LocalDateTime getFechaCierre() {
		return fechaCierre;
	}

	public void setFechaCierre(LocalDateTime fechaCierre) {
		this.fechaCierre = fechaCierre;
	}

	public String getObservacionCierre() {
		return observacionCierre;
	}

	public void setObservacionCierre(String observacionCierre) {
		this.observacionCierre = observacionCierre;
	}

	public String getUsuarioRegistro() {
		return usuarioRegistro;
	}

	public void setUsuarioRegistro(String usuarioRegistro) {
		this.usuarioRegistro = usuarioRegistro;
	}
}
