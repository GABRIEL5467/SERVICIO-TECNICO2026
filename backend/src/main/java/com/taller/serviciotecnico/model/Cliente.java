package com.taller.serviciotecnico.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(name = "clientes", uniqueConstraints = @UniqueConstraint(name = "uk_cliente_identificacion", columnNames = "numero_identificacion"))
public class Cliente {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 20)
	@Column(name = "tipo_identificacion", nullable = false, length = 20)
	private String tipoIdentificacion = "07";

	@NotBlank
	@Size(max = 30)
	@Column(name = "numero_identificacion", nullable = false, length = 30)
	private String numeroIdentificacion;

	@NotBlank
	@Size(max = 200)
	@Column(name = "nombre", nullable = false, length = 200)
	private String nombre;

	@Size(max = 50)
	@Column(name = "telefono", length = 50)
	private String telefono;

	@Size(max = 150)
	@Column(name = "email", length = 150)
	private String email;

	@Size(max = 300)
	@Column(name = "direccion", length = 300)
	private String direccion;

	@Column(name = "is_consumidor_final", nullable = false)
	private Boolean esConsumidorFinal = true;

	@Column(name = "credito_disponible", precision = 12, scale = 2)
	private BigDecimal creditoDisponible = BigDecimal.ZERO;

	public Cliente() {
	}

	public Long getId() { return id; }
	public void setId(Long id) { this.id = id; }

	public String getTipoIdentificacion() { return tipoIdentificacion; }
	public void setTipoIdentificacion(String tipoIdentificacion) { this.tipoIdentificacion = tipoIdentificacion; }

	public String getNumeroIdentificacion() { return numeroIdentificacion; }
	public void setNumeroIdentificacion(String numeroIdentificacion) { this.numeroIdentificacion = numeroIdentificacion; }

	public String getNombre() { return nombre; }
	public void setNombre(String nombre) { this.nombre = nombre; }

	public String getTelefono() { return telefono; }
	public void setTelefono(String telefono) { this.telefono = telefono; }

	public String getEmail() { return email; }
	public void setEmail(String email) { this.email = email; }

	public String getDireccion() { return direccion; }
	public void setDireccion(String direccion) { this.direccion = direccion; }

	public Boolean getEsConsumidorFinal() { return esConsumidorFinal; }
	public void setEsConsumidorFinal(Boolean esConsumidorFinal) { this.esConsumidorFinal = esConsumidorFinal; }

	public BigDecimal getCreditoDisponible() { return creditoDisponible; }
	public void setCreditoDisponible(BigDecimal creditoDisponible) { this.creditoDisponible = creditoDisponible; }
}
