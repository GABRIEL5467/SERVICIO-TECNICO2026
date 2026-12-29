package com.taller.serviciotecnico.dto;

import java.util.List;

public record IngresoMasivoRequest(String numeroFactura, String proveedor, List<ItemFacturaExtraido> itemsConfirmados) {}