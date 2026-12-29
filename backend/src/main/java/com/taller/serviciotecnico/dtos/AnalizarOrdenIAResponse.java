package com.taller.serviciotecnico.dto;

import java.util.List;

public record AnalizarOrdenIAResponse(
	String diagnosticoFormal,
	String mensajeWhatsapp,
	String guiaTecnico,
	List<String> repuestosSugeridos
) {
}
