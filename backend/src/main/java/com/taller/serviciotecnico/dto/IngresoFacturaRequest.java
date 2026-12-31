package com.taller.serviciotecnico.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record IngresoFacturaRequest(
	String proveedor,
	String rucProveedor,
	String numeroFactura,
	String numeroAutorizacion,
	LocalDate fechaEmision,
	String condicionPago,
	BigDecimal totalFactura,
	List<ItemFacturaExtraido> items,
	Boolean aplicarRetencion,
	Boolean proveedorContribuyenteEspecial,
	String medioPago,
	String referenciaPago,
	String bancoOrigen
) {}
