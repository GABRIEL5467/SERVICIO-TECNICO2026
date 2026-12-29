package com.taller.serviciotecnico.publico;

import com.taller.serviciotecnico.publico.dto.ConsultaOrdenPublicaDto;
import com.taller.serviciotecnico.publico.dto.ItemProformaPublicoDto;
import com.taller.serviciotecnico.publico.dto.ProformaPublicaDto;

import java.math.BigDecimal;
import java.util.List;

public record AprobarProformaPublicaRequest(
		String numeroOrden,
		String identificacion,
		Long proformaId
) {
}