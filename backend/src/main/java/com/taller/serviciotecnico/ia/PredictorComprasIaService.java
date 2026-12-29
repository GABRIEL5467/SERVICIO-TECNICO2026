package com.taller.serviciotecnico.ia;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taller.serviciotecnico.ia.client.GeminiClient;
import com.taller.serviciotecnico.ia.dto.PredictorComprasResponse;
import com.taller.serviciotecnico.kardex.MovimientoKardexRepository;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PredictorComprasIaService {

    private final RepuestoRepository repuestoRepository;
    private final FacturaRepository facturaRepository;
    private final MovimientoKardexRepository kardexRepository;
    private final GeminiClient geminiClient;
    private final ObjectMapper objectMapper;

    public PredictorComprasIaService(RepuestoRepository repuestoRepository, FacturaRepository facturaRepository, MovimientoKardexRepository kardexRepository, GeminiClient geminiClient, ObjectMapper objectMapper) {
        this.repuestoRepository = repuestoRepository;
        this.facturaRepository = facturaRepository;
        this.kardexRepository = kardexRepository;
        this.geminiClient = geminiClient;
        this.objectMapper = objectMapper;
    }

    public PredictorComprasResponse predecir() {
        List<Repuesto> productos = repuestoRepository.findAll();
        LocalDateTime hace30 = LocalDateTime.now().minusDays(30);
        StringBuilder data = new StringBuilder();
        for (Repuesto r : productos) {
            int salidas = facturaRepository.findAll().stream()
                    .filter(f -> f.getFechaEmision() != null && f.getFechaEmision().isAfter(hace30) && !"ANULADA".equals(f.getEstadoFactura()))
                    .flatMap(f -> f.getDetalles().stream())
                    .filter(d -> d.getProductoId() != null && d.getProductoId().equals(r.getId()))
                    .mapToInt(d -> d.getCantidad() != null ? d.getCantidad() : 0)
                    .sum();
            data.append(r.getCodigo()).append(" | ").append(r.getNombre()).append(" | stock=").append(r.getStock()).append(" | salidas30d=").append(salidas).append(" | costo=").append(r.getCostoPromedio()).append("\n");
        }
        if (productos.isEmpty()) {
            return new PredictorComprasResponse("Sin productos para analizar.", BigDecimal.ZERO, List.of(), List.of());
        }
        String prompt = "Analiza este inventario y devuelve JSON con resumenEjecutivoCompras, inversionTotalSugeridaUsd, productosUrgentes y capitalDormido.\n" + data;
        try {
            String json = geminiClient.generarJsonDesdeTexto(prompt, 0.2);
            JsonNode root = objectMapper.readTree(json);
            return new PredictorComprasResponse(
                    root.path("resumenEjecutivoCompras").asText("Sin resumen"),
                    root.path("inversionTotalSugeridaUsd").decimalValue(),
                    List.of(),
                    List.of()
            );
        } catch (Exception e) {
            return new PredictorComprasResponse("Error al consultar IA.", BigDecimal.ZERO, List.of(), List.of());
        }
    }
}
