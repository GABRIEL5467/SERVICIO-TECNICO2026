package com.taller.serviciotecnico.nomina;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.taller.serviciotecnico.contabilidad.ContabilidadService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/nomina")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
public class NominaController {

    private final NominaService nominaService;
    private final ContabilidadService contabilidadService;

    public NominaController(NominaService nominaService, ContabilidadService contabilidadService) {
        this.nominaService = nominaService;
        this.contabilidadService = contabilidadService;
    }

    /* ==================== EMPLEADOS ==================== */

    @GetMapping("/empleados")
    public ResponseEntity<?> listarEmpleados(@RequestParam(required = false) String buscar) {
        return ResponseEntity.ok(nominaService.listarEmpleados(buscar));
    }

    @PostMapping("/empleados")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> crearEmpleado(@RequestBody Map<String, Object> request) {
        try {
            return ResponseEntity.ok(nominaService.crearEmpleado(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /* ==================== ROLES DE PAGO ==================== */

    @GetMapping("/roles")
    public ResponseEntity<?> listarRoles(
            @RequestParam(required = false) String periodoMes,
            @RequestParam(required = false) String estado) {
        return ResponseEntity.ok(nominaService.listarRoles(periodoMes, estado));
    }

    @PostMapping("/procesar-empleado")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> procesarEmpleado(@RequestBody Map<String, Object> request) {
        try {
            Long empleadoId = Long.valueOf(request.get("empleadoId").toString());
            String periodoMes = (String) request.get("periodoMes");
            BigDecimal horasExtras = request.get("horasExtrasBonos") != null
                    ? new BigDecimal(request.get("horasExtrasBonos").toString()) : BigDecimal.ZERO;
            BigDecimal decimoTercero = request.get("decimoTerceroRol") != null
                    ? new BigDecimal(request.get("decimoTerceroRol").toString()) : BigDecimal.ZERO;
            BigDecimal decimoCuarto = request.get("decimoCuartoRol") != null
                    ? new BigDecimal(request.get("decimoCuartoRol").toString()) : BigDecimal.ZERO;
            BigDecimal fondosReserva = request.get("fondosReservaRol") != null
                    ? new BigDecimal(request.get("fondosReservaRol").toString()) : BigDecimal.ZERO;
            BigDecimal anticipos = request.get("anticiposPrestamos") != null
                    ? new BigDecimal(request.get("anticiposPrestamos").toString()) : BigDecimal.ZERO;

            return ResponseEntity.ok(nominaService.procesarEmpleado(
                    empleadoId, periodoMes, horasExtras, decimoTercero, decimoCuarto, fondosReserva, anticipos));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/procesar-mes")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> procesarMes(@RequestBody Map<String, Object> request) {
        try {
            String periodoMes = (String) request.get("periodoMes");
            if (periodoMes == null || periodoMes.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "periodoMes es obligatorio (YYYY-MM)"));
            }
            return ResponseEntity.ok(nominaService.procesarMes(periodoMes));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/roles/{id}/pagar")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> marcarPagado(@PathVariable Long id) {
        try {
            nominaService.marcarPagado(id);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /* ==================== PDF ROL DE PAGO INDIVIDUAL ==================== */

    @GetMapping("/roles/{id}/pdf")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR','RECEPCION')")
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        Map<String, Object> rol = nominaService.obtenerRol(id);
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            Document document = new Document(PageSize.A4, 54, 54, 72, 54);
            PdfWriter.getInstance(document, baos);
            document.open();

            Font titleFont = new Font(Font.HELVETICA, 16, Font.BOLD, new Color(30, 58, 138));
            Font subFont = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.GRAY);
            Font labelFont = new Font(Font.HELVETICA, 8, Font.BOLD, new Color(60, 60, 60));
            Font valueFont = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.BLACK);
            Font totalFont = new Font(Font.HELVETICA, 10, Font.BOLD, new Color(30, 58, 138));

            Paragraph title = new Paragraph("ROL DE PAGO - NÓMINA", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            Paragraph sub = new Paragraph("Sistema de Nómina - COMSOFT  |  NIIF Ecuador  |  " +
                    LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")), subFont);
            sub.setAlignment(Element.ALIGN_CENTER);
            sub.setSpacingAfter(14);
            document.add(sub);

            // Datos del empleado y periodo
            PdfPTable infoTable = new PdfPTable(2);
            infoTable.setWidthPercentage(100);
            addInfoCell(infoTable, "Empleado:", String.valueOf(rol.get("empleadoNombre")), labelFont, valueFont);
            addInfoCell(infoTable, "Cédula:", String.valueOf(rol.get("empleadoCedula")), labelFont, valueFont);
            addInfoCell(infoTable, "Período:", String.valueOf(rol.get("periodoMes")), labelFont, valueFont);
            addInfoCell(infoTable, "Estado:", String.valueOf(rol.get("estado")), labelFont, valueFont);
            document.add(infoTable);

            document.add(new Paragraph(" "));

            // Tabla de ingresos y egresos
            PdfPTable dataTable = new PdfPTable(2);
            dataTable.setWidthPercentage(100);

            addSectionHeader(dataTable, "CONCEPTO", "VALOR", labelFont);

            addDataRow(dataTable, "Sueldo ganado", formatoMoneda(rol.get("sueldoGanado")), valueFont);
            addDataRow(dataTable, "Horas extras / Bonos", formatoMoneda(rol.get("horasExtrasBonos")), valueFont);
            addDataRow(dataTable, "Décimo tercero (rol)", formatoMoneda(rol.get("decimoTerceroRol")), valueFont);
            addDataRow(dataTable, "Décimo cuarto (rol)", formatoMoneda(rol.get("decimoCuartoRol")), valueFont);
            addDataRow(dataTable, "Fondos de reserva (rol)", formatoMoneda(rol.get("fondosReservaRol")), valueFont);

            PdfPCell totalIngresosLabel = new PdfPCell(new Phrase("TOTAL INGRESOS", totalFont));
            totalIngresosLabel.setBackgroundColor(new Color(230, 240, 250));
            totalIngresosLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(totalIngresosLabel);
            PdfPCell totalIngresosVal = new PdfPCell(new Phrase(formatoMoneda(rol.get("totalIngresos")), totalFont));
            totalIngresosVal.setBackgroundColor(new Color(230, 240, 250));
            totalIngresosVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(totalIngresosVal);

            addDataRow(dataTable, "Aporte personal IESS (9.45%)", formatoMoneda(rol.get("aportePersonalIess")), valueFont);
            addDataRow(dataTable, "Anticipos / Préstamos", formatoMoneda(rol.get("anticiposPrestamos")), valueFont);

            PdfPCell totalEgresosLabel = new PdfPCell(new Phrase("TOTAL EGRESOS", totalFont));
            totalEgresosLabel.setBackgroundColor(new Color(250, 230, 230));
            totalEgresosLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(totalEgresosLabel);
            PdfPCell totalEgresosVal = new PdfPCell(new Phrase(formatoMoneda(rol.get("totalEgresos")), totalFont));
            totalEgresosVal.setBackgroundColor(new Color(250, 230, 230));
            totalEgresosVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(totalEgresosVal);

            PdfPCell liquidoLabel = new PdfPCell(new Phrase("LÍQUIDO A PAGAR", totalFont));
            liquidoLabel.setBackgroundColor(new Color(230, 250, 230));
            liquidoLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(liquidoLabel);
            PdfPCell liquidoVal = new PdfPCell(new Phrase(formatoMoneda(rol.get("liquidoAPagar")), totalFont));
            liquidoVal.setBackgroundColor(new Color(230, 250, 230));
            liquidoVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            dataTable.addCell(liquidoVal);

            document.add(dataTable);

            document.add(new Paragraph(" "));

            // Costo patronal
            PdfPTable costoTable = new PdfPTable(2);
            costoTable.setWidthPercentage(100);
            addSectionHeader(costoTable, "COSTO PATRONAL", "VALOR", labelFont);
            addDataRow(costoTable, "Aporte patronal IESS (11.15%)", formatoMoneda(rol.get("aportePatronalIess")), valueFont);
            addDataRow(costoTable, "IECE y SECAP (1.00%)", formatoMoneda(rol.get("ieceSecap")), valueFont);
            addDataRow(costoTable, "Provisión décimo tercero (8.33%)", formatoMoneda(rol.get("provisionDecimoTercero")), valueFont);
            addDataRow(costoTable, "Provisión décimo cuarto ($40.17)", formatoMoneda(rol.get("provisionDecimoCuarto")), valueFont);
            document.add(costoTable);

            document.add(new Paragraph(" "));

            // Firmas
            PdfPTable firmaTable = new PdfPTable(2);
            firmaTable.setWidthPercentage(100);
            firmaTable.setSpacingBefore(20);

            PdfPCell empFirma = new PdfPCell();
            empFirma.setBorder(PdfPCell.NO_BORDER);
            Paragraph empLine = new Paragraph("____________________________", valueFont);
            empLine.setAlignment(Element.ALIGN_CENTER);
            empFirma.addElement(empLine);
            empFirma.addElement(new Paragraph(" ", valueFont));
            Paragraph empLabel = new Paragraph("Empleador / Representante Legal", labelFont);
            empLabel.setAlignment(Element.ALIGN_CENTER);
            empFirma.addElement(empLabel);
            firmaTable.addCell(empFirma);

            PdfPCell trabFirma = new PdfPCell();
            trabFirma.setBorder(PdfPCell.NO_BORDER);
            Paragraph trabLine = new Paragraph("____________________________", valueFont);
            trabLine.setAlignment(Element.ALIGN_CENTER);
            trabFirma.addElement(trabLine);
            trabFirma.addElement(new Paragraph(" ", valueFont));
            Paragraph trabLabel = new Paragraph("Trabajador (Conforme)", labelFont);
            trabLabel.setAlignment(Element.ALIGN_CENTER);
            trabFirma.addElement(trabLabel);
            firmaTable.addCell(trabFirma);
            document.add(firmaTable);

            document.close();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "rol_pago_" + rol.get("periodoMes") + "_" + rol.get("empleadoCedula") + ".pdf");
            return ResponseEntity.ok().headers(headers).body(baos.toByteArray());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    /* ==================== HELPERS PDF ==================== */

    private void addInfoCell(PdfPTable table, String label, String value, Font labelFont, Font valueFont) {
        PdfPCell l = new PdfPCell(new Phrase(label, labelFont));
        l.setBorder(PdfPCell.NO_BORDER);
        table.addCell(l);
        PdfPCell v = new PdfPCell(new Phrase(value, valueFont));
        v.setBorder(PdfPCell.NO_BORDER);
        table.addCell(v);
    }

    private void addSectionHeader(PdfPTable table, String c1, String c2, Font font) {
        PdfPCell h1 = new PdfPCell(new Phrase(c1, font));
        h1.setBackgroundColor(new Color(200, 200, 200));
        h1.setHorizontalAlignment(Element.ALIGN_LEFT);
        table.addCell(h1);
        PdfPCell h2 = new PdfPCell(new Phrase(c2, font));
        h2.setBackgroundColor(new Color(200, 200, 200));
        h2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(h2);
    }

    private void addDataRow(PdfPTable table, String concepto, String valor, Font font) {
        table.addCell(new PdfPCell(new Phrase(concepto, font)));
        PdfPCell v = new PdfPCell(new Phrase(valor, font));
        v.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(v);
    }

    private String formatoMoneda(Object valor) {
        if (valor == null) return "0.00";
        BigDecimal bd;
        if (valor instanceof BigDecimal) bd = (BigDecimal) valor;
        else bd = new BigDecimal(valor.toString());
        return bd.setScale(2, BigDecimal.ROUND_HALF_UP).toString();
    }
}
