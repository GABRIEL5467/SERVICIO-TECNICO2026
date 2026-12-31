package com.taller.serviciotecnico.configuracion;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "empresa_config")
public class EmpresaConfig {
    @Id
    private Long id = 1L;

    @Column(name = "razon_social")
    private String razonSocial = "SOPORTE COMSOFT";
    @Column(name = "nombre_comercial")
    private String nombreComercial = "Soporte COMSOFT";
    @Column(name = "ruc")
    private String ruc = "1790000000001";
    @Column(name = "direccion_matriz")
    private String direccionMatriz = "Amaguaña - Quito, Ecuador";
    @Column(name = "direccion_establecimiento")
    private String direccionEstablecimiento = "Amaguaña - Quito, Ecuador";
    @Column(name = "telefono")
    private String telefono = "593984463249";
    @Column(name = "correo_electronico")
    private String correoElectronico;
    @Column(name = "regimen_tributario")
    private String regimenTributario = "CONTRIBUYENTE RÉGIMEN RIMPE";
    @Column(name = "contribuyente_especial")
    private String contribuyenteEspecial;
    @Column(name = "establecimiento")
    private String establecimiento = "001";
    @Column(name = "punto_emision")
    private String puntoEmision = "001";
    @Column(name = "ambiente_sri")
    private String ambienteSri = "2";
    @Column(name = "obligado_contabilidad")
    private String obligadoContabilidad = "SI";
    @Column(name = "tarifa_iva_default", precision = 5, scale = 2)
    private BigDecimal tarifaIvaDefault = new BigDecimal("15.00");
    @Column(name = "sbu_vigente", precision = 10, scale = 2)
    private BigDecimal sbuVigente = new BigDecimal("482.00");
    @Column(name = "es_agente_retencion")
    private Boolean esAgenteRetencion = false;
    @Column(name = "resolucion_agente_retencion")
    private String resolucionAgenteRetencion;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getRazonSocial() { return razonSocial; }
    public void setRazonSocial(String razonSocial) { this.razonSocial = razonSocial; }
    public String getNombreComercial() { return nombreComercial; }
    public void setNombreComercial(String nombreComercial) { this.nombreComercial = nombreComercial; }
    public String getRuc() { return ruc; }
    public void setRuc(String ruc) { this.ruc = ruc; }
    public String getDireccionMatriz() { return direccionMatriz; }
    public void setDireccionMatriz(String direccionMatriz) { this.direccionMatriz = direccionMatriz; }
    public String getDireccionEstablecimiento() { return direccionEstablecimiento; }
    public void setDireccionEstablecimiento(String direccionEstablecimiento) { this.direccionEstablecimiento = direccionEstablecimiento; }
    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }
    public String getCorreoElectronico() { return correoElectronico; }
    public void setCorreoElectronico(String correoElectronico) { this.correoElectronico = correoElectronico; }
    public String getRegimenTributario() { return regimenTributario; }
    public void setRegimenTributario(String regimenTributario) { this.regimenTributario = regimenTributario; }
    public String getContribuyenteEspecial() { return contribuyenteEspecial; }
    public void setContribuyenteEspecial(String contribuyenteEspecial) { this.contribuyenteEspecial = contribuyenteEspecial; }
    public String getEstablecimiento() { return establecimiento; }
    public void setEstablecimiento(String establecimiento) { this.establecimiento = establecimiento; }
    public String getPuntoEmision() { return puntoEmision; }
    public void setPuntoEmision(String puntoEmision) { this.puntoEmision = puntoEmision; }
    public String getAmbienteSri() { return ambienteSri; }
    public void setAmbienteSri(String ambienteSri) { this.ambienteSri = ambienteSri; }
    public String getObligadoContabilidad() { return obligadoContabilidad; }
    public void setObligadoContabilidad(String obligadoContabilidad) { this.obligadoContabilidad = obligadoContabilidad; }
    public BigDecimal getTarifaIvaDefault() { return tarifaIvaDefault; }
    public void setTarifaIvaDefault(BigDecimal tarifaIvaDefault) { this.tarifaIvaDefault = tarifaIvaDefault; }
    public BigDecimal getSbuVigente() { return sbuVigente; }
    public void setSbuVigente(BigDecimal sbuVigente) { this.sbuVigente = sbuVigente; }
    public Boolean getEsAgenteRetencion() { return esAgenteRetencion; }
    public void setEsAgenteRetencion(Boolean esAgenteRetencion) { this.esAgenteRetencion = esAgenteRetencion; }
    public String getResolucionAgenteRetencion() { return resolucionAgenteRetencion; }
    public void setResolucionAgenteRetencion(String resolucionAgenteRetencion) { this.resolucionAgenteRetencion = resolucionAgenteRetencion; }
}
