package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "compra_factura", uniqueConstraints = @UniqueConstraint(name = "uk_compra_factura_ruc_numero", columnNames = { "ruc_proveedor", "numero_factura" }))
public class CompraFactura {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 150)
	@Column(name = "proveedor", nullable = false, length = 150)
	private String proveedor;

	@NotBlank
	@Size(max = 20)
	@Column(name = "ruc_proveedor", nullable = false, length = 20)
	private String rucProveedor;

	@NotBlank
	@Size(max = 50)
	@Column(name = "numero_factura", nullable = false, length = 50)
	private String numeroFactura;

	@Column(name = "numero_autorizacion", length = 64)
	private String numeroAutorizacion;

	@Column(name = "fecha_emision")
	private LocalDateTime fechaEmision;

	@NotNull
	@Column(name = "total_factura", precision = 12, scale = 4, nullable = false)
	private BigDecimal totalFactura = BigDecimal.ZERO;

	@Column(name = "saldo_pendiente", precision = 12, scale = 4)
	private BigDecimal saldoPendiente = BigDecimal.ZERO;

	@Column(name = "usuario_registro", length = 150)
	private String usuarioRegistro;

	@Column(name = "cantidad_items", nullable = false)
	private int cantidadItems = 0;

	@Column(name = "fecha_registro", nullable = false)
	private LocalDateTime fechaRegistro = LocalDateTime.now();

	@Column(name = "condicion_pago", length = 20)
	private String condicionPago;
	@Column(name = "medio_pago", length = 30)
	private String medioPago;

	public CompraFactura() {
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getProveedor() {
		return proveedor;
	}

	public void setProveedor(String proveedor) {
		this.proveedor = proveedor;
	}

	public String getRucProveedor() {
		return rucProveedor;
	}

	public void setRucProveedor(String rucProveedor) {
		this.rucProveedor = rucProveedor;
	}

	public String getNumeroFactura() {
		return numeroFactura;
	}

	public void setNumeroFactura(String numeroFactura) {
		this.numeroFactura = numeroFactura;
	}

	public String getNumeroAutorizacion() {
		return numeroAutorizacion;
	}

	public void setNumeroAutorizacion(String numeroAutorizacion) {
		this.numeroAutorizacion = numeroAutorizacion;
	}

	public LocalDateTime getFechaEmision() {
		return fechaEmision;
	}

	public void setFechaEmision(LocalDateTime fechaEmision) {
		this.fechaEmision = fechaEmision;
	}

	public BigDecimal getTotalFactura() {
		return totalFactura;
	}

	public void setTotalFactura(BigDecimal totalFactura) {
		this.totalFactura = totalFactura;
	}

	public BigDecimal getSaldoPendiente() {
		return saldoPendiente;
	}

	public void setSaldoPendiente(BigDecimal saldoPendiente) {
		this.saldoPendiente = saldoPendiente;
	}

	public String getUsuarioRegistro() {
		return usuarioRegistro;
	}

	public void setUsuarioRegistro(String usuarioRegistro) {
		this.usuarioRegistro = usuarioRegistro;
	}

	public int getCantidadItems() {
		return cantidadItems;
	}

	public void setCantidadItems(int cantidadItems) {
		this.cantidadItems = cantidadItems;
	}

	public LocalDateTime getFechaRegistro() {
		return fechaRegistro;
	}

	public void setFechaRegistro(LocalDateTime fechaRegistro) {
		this.fechaRegistro = fechaRegistro;
	}

	public String getCondicionPago() {
		return condicionPago;
	}

	public void setCondicionPago(String condicionPago) {
		this.condicionPago = condicionPago;
	}

	public String getMedioPago() {
		return medioPago;
	}

	public void setMedioPago(String medioPago) {
		this.medioPago = medioPago;
	}
}
