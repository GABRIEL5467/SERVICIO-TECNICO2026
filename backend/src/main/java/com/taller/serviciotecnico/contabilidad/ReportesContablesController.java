package com.taller.serviciotecnico.contabilidad;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.PageSize;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.Map;

@RestController
@RequestMapping("/api/contabilidad/reportes")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR','RECEPCION')")
public class ReportesContablesController {
    private static final Logger log = LoggerFactory.getLogger(ReportesContablesController.class);
    private final ReportesContablesService service;

    public ReportesContablesController(ReportesContablesService service) {
        this.service = service;
    }

    private static final Set<String> TIPOS = Set.of(
        "estado-resultados", "balance-general", "balance-comprobacion",
        "libro-diario", "libro-mayor", "resumen-tributario",
        "libro-ventas", "libro-compras", "retenciones"
    );

    @GetMapping("/{tipo}")
    public ResponseEntity<?> generar(@PathVariable String tipo,
                                     @RequestParam(required = false) String desde,
                                     @RequestParam(required = false) String hasta) {
        if (!TIPOS.contains(tipo)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tipo de reporte no válido: " + tipo));
        }
        LocalDateTime d = parseFechaDesde(desde);
        LocalDateTime h = parseFechaHasta(hasta);
        try {
            return ResponseEntity.ok(service.generar(tipo, d, h));
        } catch (Exception e) {
            log.error("Error generando reporte {} desde={} hasta={}", tipo, desde, hasta, e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Error generando reporte: " + e.getMessage()));
        }
    }

    @GetMapping("/{tipo}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String tipo,
                                      @RequestParam(required = false) String desde,
                                      @RequestParam(required = false) String hasta) {
        if (!TIPOS.contains(tipo)) {
            return ResponseEntity.badRequest().build();
        }
        LocalDateTime d = parseFechaDesde(desde);
        LocalDateTime h = parseFechaHasta(hasta);
        Map<String, Object> reporte;
        try {
            reporte = service.generar(tipo, d, h);
        } catch (Exception e) {
            log.error("Error generando reporte PDF {} desde={} hasta={}", tipo, desde, hasta, e);
            return ResponseEntity.internalServerError().build();
        }

        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            Document document = new Document(PageSize.A4.rotate(), 36, 36, 54, 36);
            PdfWriter.getInstance(document, baos);
            document.open();

            Font titleFont = new Font(Font.HELVETICA, 16, Font.BOLD, Color.DARK_GRAY);
            Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, Color.GRAY);
            Font cellFont = new Font(Font.HELVETICA, 8, Font.NORMAL, Color.BLACK);
            Font headerFont = new Font(Font.HELVETICA, 8, Font.BOLD, Color.WHITE);

            Paragraph title = new Paragraph(tituloReporte(tipo), titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            String periodo = "Desde: " + (d != null ? d.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "—")
                + "   Hasta: " + (h != null ? h.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "—")
                + "   Generado: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
            Paragraph sub = new Paragraph(periodo, subFont);
            sub.setAlignment(Element.ALIGN_CENTER);
            sub.setSpacingAfter(12);
            document.add(sub);

            PdfPTable table = buildTable(tipo, reporte, cellFont, headerFont);
            document.add(table);

            document.close();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "reporte_" + tipo + ".pdf");
            return ResponseEntity.ok().headers(headers).body(baos.toByteArray());
        } catch (Exception e) {
            log.error("Error construyendo PDF del reporte {} desde={} hasta={}", tipo, desde, hasta, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    private String tituloReporte(String tipo) {
        return switch (tipo) {
            case "estado-resultados" -> "Estado de Resultados (NIIF para Pymes)";
            case "balance-general" -> "Balance General";
            case "balance-comprobacion" -> "Balance de Comprobación";
            case "libro-diario" -> "Libro Diario";
            case "libro-mayor" -> "Libro Mayor";
            case "resumen-tributario" -> "Resumen Tributario SRI (IVA y Retenciones)";
            case "libro-ventas" -> "Libro de Ventas";
            case "libro-compras" -> "Libro de Compras";
            case "retenciones" -> "Libro de Retenciones";
            default -> tipo;
        };
    }

    @SuppressWarnings("unchecked")
    private PdfPTable buildTable(String tipo, Map<String, Object> reporte,
                                 Font cellFont, Font headerFont) throws Exception {
        Map<String, Object> data = (Map<String, Object>) reporte.get("data");

        return switch (tipo) {
            case "estado-resultados" -> tablaKV(data, new String[]{"Concepto", "Valor"},
                List.of(Map.entry("Ingresos (grupo 4)", data.get("ingresos")),
                    Map.entry("Costos (grupo 5)", data.get("costos")),
                    Map.entry("Gastos (grupo 6)", data.get("gastos")),
                    Map.entry("Utilidad Neta", data.get("utilidadNeta"))), cellFont, headerFont);
            case "balance-general" -> tablaKV(data, new String[]{"Concepto", "Valor"},
                List.of(Map.entry("Activo (grupo 1)", data.get("activo")),
                    Map.entry("Pasivo (grupo 2)", data.get("pasivo")),
                    Map.entry("Patrimonio (grupo 3)", data.get("patrimonio")),
                    Map.entry("Resultado del ejercicio", data.get("resultadoEjercicio"))), cellFont, headerFont);
            case "balance-comprobacion" -> tablaComprobacion(data, cellFont, headerFont);
            case "libro-diario" -> tablaLibroDiario(data, cellFont, headerFont);
            case "libro-mayor" -> tablaLibroMayor(data, cellFont, headerFont);
            case "resumen-tributario" -> tablaKV(data, new String[]{"Concepto", "Valor"},
                List.of(Map.entry("IVA Ventas (15%)", data.get("ivaVentas")),
                    Map.entry("IVA Compras Crédito Fiscal", data.get("ivaComprasCreditoFiscal")),
                    Map.entry("IVA Neto a Pagar", data.get("ivaNetoAPagar")),
                    Map.entry("Ret. Renta Recibidas", data.get("retencionesRentaRecibidas")),
                    Map.entry("Ret. IVA Recibidas", data.get("retencionesIvaRecibidas")),
                    Map.entry("Ret. Renta Emitidas", data.get("retencionesRentaEmitidas")),
                    Map.entry("Ret. IVA Emitidas", data.get("retencionesIvaEmitidas"))), cellFont, headerFont);
            case "libro-ventas" -> tablaLibroVentas(data, cellFont, headerFont);
            case "libro-compras" -> tablaLibroVentas(data, cellFont, headerFont);
            case "retenciones" -> tablaLibroVentas(data, cellFont, headerFont);
            default -> new PdfPTable(1);
        };
    }

    private PdfPTable tablaKV(Map<String, Object> data, String[] headers,
                              List<Map.Entry<String, Object>> rows, Font cellFont, Font headerFont) {
        PdfPTable table = new PdfPTable(2);
        table.setWidthPercentage(100);
        addHeader(table, headers, headerFont);
        for (Map.Entry<String, Object> r : rows) {
            table.addCell(new PdfPCell(new Phrase(r.getKey(), cellFont)));
            PdfPCell v = new PdfPCell(new Phrase(formatoMoneda(r.getValue()), cellFont));
            v.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(v);
        }
        return table;
    }

    @SuppressWarnings("unchecked")
    private PdfPTable tablaComprobacion(Map<String, Object> data, Font cellFont, Font headerFont) {
        List<Map<String, Object>> filas = (List<Map<String, Object>>) data.get("filas");
        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        addHeader(table, new String[]{"Código", "Cuenta", "Tipo", "Debe", "Haber", "Saldo"}, headerFont);
        for (Map<String, Object> f : filas) {
            table.addCell(new PdfPCell(new Phrase((String) f.get("codigo"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("nombre"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("tipo"), cellFont)));
            addCeldaMoneda(table, f.get("debe"), cellFont);
            addCeldaMoneda(table, f.get("haber"), cellFont);
            addCeldaMoneda(table, f.get("saldo"), cellFont);
        }
        table.addCell(new PdfPCell(new Phrase("TOTALES", headerFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        addCeldaMoneda(table, data.get("totalDebe"), headerFont);
        addCeldaMoneda(table, data.get("totalHaber"), headerFont);
        addCeldaMoneda(table, data.get("totalHaber"), headerFont);
        return table;
    }

    @SuppressWarnings("unchecked")
    private PdfPTable tablaLibroDiario(Map<String, Object> data, Font cellFont, Font headerFont) {
        List<Map<String, Object>> filas = (List<Map<String, Object>>) data.get("filas");
        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        addHeader(table, new String[]{"Asiento", "Fecha", "Glosa", "Cuenta", "Debe", "Haber"}, headerFont);
        for (Map<String, Object> f : filas) {
            table.addCell(new PdfPCell(new Phrase((String) f.get("numeroAsiento"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("fecha"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("glosa"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("cuentaCodigo") + " " + f.get("cuentaNombre"), cellFont)));
            addCeldaMoneda(table, f.get("debe"), cellFont);
            addCeldaMoneda(table, f.get("haber"), cellFont);
        }
        table.addCell(new PdfPCell(new Phrase("TOTALES", headerFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        addCeldaMoneda(table, data.get("totalDebe"), headerFont);
        addCeldaMoneda(table, data.get("totalHaber"), headerFont);
        return table;
    }

    @SuppressWarnings("unchecked")
    private PdfPTable tablaLibroMayor(Map<String, Object> data, Font cellFont, Font headerFont) {
        List<Map<String, Object>> cuentas = (List<Map<String, Object>>) data.get("cuentas");
        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        addHeader(table, new String[]{"Código", "Cuenta", "Naturaleza", "Debe", "Haber", "Saldo"}, headerFont);
        for (Map<String, Object> c : cuentas) {
            table.addCell(new PdfPCell(new Phrase((String) c.get("codigo"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) c.get("nombre"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) c.get("naturaleza"), cellFont)));
            addCeldaMoneda(table, c.get("debe"), cellFont);
            addCeldaMoneda(table, c.get("haber"), cellFont);
            addCeldaMoneda(table, c.get("saldo"), cellFont);
        }
        table.addCell(new PdfPCell(new Phrase("TOTALES", headerFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        addCeldaMoneda(table, data.get("totalDebe"), headerFont);
        addCeldaMoneda(table, data.get("totalHaber"), headerFont);
        addCeldaMoneda(table, data.get("totalHaber"), headerFont);
        return table;
    }

    @SuppressWarnings("unchecked")
    private PdfPTable tablaLibroVentas(Map<String, Object> data, Font cellFont, Font headerFont) {
        List<Map<String, Object>> filas = (List<Map<String, Object>>) data.get("filas");
        PdfPTable table = new PdfPTable(5);
        table.setWidthPercentage(100);
        addHeader(table, new String[]{"Comprobante", "Fecha", "Cliente", "Total", "IVA"}, headerFont);
        for (Map<String, Object> f : filas) {
            table.addCell(new PdfPCell(new Phrase((String) f.get("numeroComprobante"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("fecha"), cellFont)));
            table.addCell(new PdfPCell(new Phrase((String) f.get("cliente"), cellFont)));
            addCeldaMoneda(table, f.get("total"), cellFont);
            addCeldaMoneda(table, f.get("iva"), cellFont);
        }
        table.addCell(new PdfPCell(new Phrase("TOTALES", headerFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        table.addCell(new PdfPCell(new Phrase("", cellFont)));
        addCeldaMoneda(table, data.get("totalVentas"), headerFont);
        addCeldaMoneda(table, data.get("totalIva"), headerFont);
        return table;
    }

    private void addHeader(PdfPTable table, String[] headers, Font headerFont) {
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, headerFont));
            cell.setBackgroundColor(new Color(200, 200, 200));
            table.addCell(cell);
        }
    }

    private void addCeldaMoneda(PdfPTable table, Object valor, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(formatoMoneda(valor), font));
        cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(cell);
    }

    private String formatoMoneda(Object valor) {
        if (valor == null) return "0.00";
        BigDecimal bd;
        if (valor instanceof BigDecimal) bd = (BigDecimal) valor;
        else bd = new BigDecimal(valor.toString());
        return bd.setScale(2, BigDecimal.ROUND_HALF_UP).toString();
    }

    private LocalDateTime parseFechaDesde(String s) {
        if (s == null || s.isBlank()) return LocalDate.MIN.atStartOfDay();
        try {
            return LocalDate.parse(s, DateTimeFormatter.ISO_LOCAL_DATE).atStartOfDay();
        } catch (Exception e) {
            log.warn("Fecha 'desde' inválida: {}, se usa valor por defecto", s, e);
            return LocalDate.MIN.atStartOfDay();
        }
    }

    private LocalDateTime parseFechaHasta(String s) {
        if (s == null || s.isBlank()) return LocalDate.now().atTime(LocalTime.MAX);
        try {
            return LocalDate.parse(s, DateTimeFormatter.ISO_LOCAL_DATE).atTime(LocalTime.MAX);
        } catch (Exception e) {
            log.warn("Fecha 'hasta' inválida: {}, se usa valor por defecto", s, e);
            return LocalDate.now().atTime(LocalTime.MAX);
        }
    }
}
