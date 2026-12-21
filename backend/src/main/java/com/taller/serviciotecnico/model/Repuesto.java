package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "repuestos")
public class Repuesto {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 150)
	@Column(name = "nombre", nullable = false, length = 150)
	private String nombre;

	@Size(max = 100)
	@Column(name = "codigo", length = 100)
	private String codigo;

	@Column(name = "stock", nullable = false)
	private Integer stock = 0;

	@NotNull
	@DecimalMin("0")
	@Column(name = "precio_unitario", nullable = false)
	private Double precioUnitario = 0.0;

	@Size(max = 500)
	@Column(name = "descripcion", length = 500)
	private String descripcion;

	public Repuesto() {
	}

	public Repuesto(String nombre, String codigo, Integer stock, Double precioUnitario, String descripcion) {
		this.nombre = nombre;
		this.codigo = codigo;
		this.stock = stock;
		this.precioUnitario = precioUnitario;
		this.descripcion = descripcion;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getNombre() {
		return nombre;
	}

	public void setNombre(String nombre) {
		this.nombre = nombre;
	}

	public String getCodigo() {
		return codigo;
	}

	public void setCodigo(String codigo) {
		this.codigo = codigo;
	}

	public Integer getStock() {
		return stock;
	}

	public void setStock(Integer stock) {
		this.stock = stock;
	}

	public Double getPrecioUnitario() {
		return precioUnitario;
	}

	public void setPrecioUnitario(Double precioUnitario) {
		this.precioUnitario = precioUnitario;
	}

	public String getDescripcion() {
		return descripcion;
	}

	public void setDescripcion(String descripcion) {
		this.descripcion = descripcion;
	}
}
