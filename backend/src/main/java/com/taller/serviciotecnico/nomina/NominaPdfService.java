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
import com.taller.serviciotecnico.configuracion.EmpresaConfig;
import com.taller.serviciotecnico.configuracion.EmpresaConfigService;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Service
public class NominaPdfService {

    private final NominaService nominaService;
    private final EmpleadoRepository empleadoRepository;
    private final EmpresaConfigService empresaConfigService;

    public NominaPdfService(NominaService nominaService,
                            EmpleadoRepository empleadoRepository,
                            EmpresaConfigService empresaConfigService) {
        this.nominaService = nominaService;
        this.empleadoRepository = empleadoRepository;
        this.empresaConfigService = empresaConfigService;
    }

    // ---------- Colores ----------
    private static final Color COLOR_DARK = new Color(15, 23, 42);       // #0f172a
    private static final Color COLOR_GRAY = new Color(71, 85, 105);      // #475569
    private static final Color COLOR_GREEN = new Color(5, 150, 105);     // #059669
    private static final Color COLOR_GREEN_LIGHT = new Color(236, 253, 245); // #ecfdf5
    private static final Color COLOR_GREEN_DARK = new Color(4, 120, 87); // #047857
    private static final Color COLOR_BORDER = new Color(203, 213, 225);  // #cbd5e1
    private static final Color COLOR_BG_SOFT = new Color(248, 250, 252); // #f8fafc
    private static final Color COLOR_LINE = new Color(226, 232, 240);    // #e2e8f0
    private static final Color COLOR_WHITE = Color.WHITE;
    private static final Color COLOR_BLACK = Color.BLACK;

    // ---------- Fuentes ----------
    private static final Font FONT_TITLE = new Font(Font.HELVETICA, 14, Font.BOLD, COLOR_DARK);
    private static final Font FONT_SUB = new Font(Font.HELVETICA, 8.5f, Font.NORMAL, COLOR_GRAY);
    private static final Font FONT_BADGE = new Font(Font.HELVETICA, 9, Font.BOLD, COLOR_WHITE);
    private static final Font FONT_PERIOD = new Font(Font.HELVETICA, 12, Font.BOLD, COLOR_DARK);
    private static final Font FONT_SMALL_GRAY = new Font(Font.HELVETICA, 8, Font.NORMAL, COLOR_GRAY);
    private static final Font FONT_BADGE_SOFT = new Font(Font.HELVETICA, 8, Font.BOLD, COLOR_GREEN_DARK);
    private static final Font FONT_CARD_TITLE = new Font(Font.HELVETICA, 8, Font.BOLD, COLOR_GREEN);
    private static final Font FONT_NAME_BOLD = new Font(Font.HELVETICA, 10, Font.BOLD, COLOR_DARK);
    private static final Font FONT_LABEL = new Font(Font.HELVETICA, 9, Font.NORMAL, COLOR_GRAY);
    private static final Font FONT_VALUE = new Font(Font.HELVETICA, 9, Font.NORMAL, COLOR_BLACK);
    private static final Font FONT_VALUE_BOLD = new Font(Font.HELVETICA, 9, Font.BOLD, COLOR_DARK);
    private static final Font FONT_TOTAL = new Font(Font.HELVETICA, 10, Font.BOLD, COLOR_DARK);
    private static final Font FONT_NETO_LABEL = new Font(Font.HELVETICA, 11, Font.BOLD, COLOR_WHITE);
    private static final Font FONT_NETO_VALUE = new Font(Font.HELVETICA, 11, Font.BOLD, COLOR_WHITE);
    private static final Font FONT_TABLE_HEADER = new Font(Font.HELVETICA, 8, Font.BOLD, COLOR_GRAY);
    private static final Font FONT_FIRMA = new Font(Font.HELVETICA, 8, Font.NORMAL, COLOR_GRAY);
    private static final Font FONT_FOOTER = new Font(Font.HELVETICA, 7.5f, Font.NORMAL, COLOR_GRAY);

    public byte[] generarPdf(Long rolId) throws Exception {
        Map<String, Object> rol = nominaService.obtenerRol(rolId);
        EmpresaConfig empresa = empresaConfigService.get();

        // Obtener empleado para fecha de ingreso y cargo
        Long empleadoId = ((Number) rol.get("empleadoId")).longValue();
        Empleado empleado = empleadoRepository.findById(empleadoId).orElse(null);

        String empleadoNombre = (String) rol.get("empleadoNombre");
        String empleadoCedula = (String) rol.get("empleadoCedula");
        String cargo = empleado != null ? empleado.getCargo() : "—";
        String fechaIngreso = empleado != null && empleado.getFechaIngreso() != null
                ? empleado.getFechaIngreso().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "—";
        BigDecimal sueldoBase = empleado != null && empleado.getSueldoBase() != null
                ? empleado.getSueldoBase() : new BigDecimal(rol.get("sueldoGanado").toString());

        String periodoMes = (String) rol.get("periodoMes");
        String estado = (String) rol.get("estado");
        BigDecimal sueldoGanado = new BigDecimal(rol.get("sueldoGanado").toString());
        BigDecimal horasExtras = new BigDecimal(rol.get("horasExtrasBonos").toString());
        BigDecimal decimoTercero = new BigDecimal(rol.get("decimoTerceroRol").toString());
        BigDecimal decimoCuarto = new BigDecimal(rol.get("decimoCuartoRol").toString());
        BigDecimal fondosReserva = new BigDecimal(rol.get("fondosReservaRol").toString());
        BigDecimal totalIngresos = new BigDecimal(rol.get("totalIngresos").toString());
        BigDecimal aportePersonalIess = new BigDecimal(rol.get("aportePersonalIess").toString());
        BigDecimal anticipos = new BigDecimal(rol.get("anticiposPrestamos").toString());
        BigDecimal totalEgresos = new BigDecimal(rol.get("totalEgresos").toString());
        BigDecimal liquidoAPagar = new BigDecimal(rol.get("liquidoAPagar").toString());
        BigDecimal aportePatronalIess = new BigDecimal(rol.get("aportePatronalIess").toString());
        BigDecimal ieceSecap = new BigDecimal(rol.get("ieceSecap").toString());
        BigDecimal provisionDt = new BigDecimal(rol.get("provisionDecimoTercero").toString());
        BigDecimal provisionDc = new BigDecimal(rol.get("provisionDecimoCuarto").toString());
        BigDecimal fondosReservaProvision = fondosReserva.compareTo(BigDecimal.ZERO) > 0 ? BigDecimal.ZERO : fondosReserva;

        // Si décimos o fondos de reserva se pagaron mensualizados, provision = 0
        boolean mensualizado = decimoTercero.compareTo(BigDecimal.ZERO) > 0
                || decimoCuarto.compareTo(BigDecimal.ZERO) > 0
                || fondosReserva.compareTo(BigDecimal.ZERO) > 0;
        if (mensualizado) {
            provisionDt = BigDecimal.ZERO;
            provisionDc = BigDecimal.ZERO;
            fondosReservaProvision = BigDecimal.ZERO;
        }

        BigDecimal totalProvisiones = aportePatronalIess.add(ieceSecap)
                .add(fondosReservaProvision).add(provisionDt).add(provisionDc);
        BigDecimal costoTotalEmpleador = totalIngresos.add(totalProvisiones);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 40, 40, 40, 40);
        PdfWriter.getInstance(document, baos);
        document.open();

        // ========== 1. CABECERA SUPERIOR ==========
        PdfPTable headerTable = new PdfPTable(2);
        headerTable.setWidthPercentage(100);
        headerTable.setWidths(new float[]{65f, 35f});
        headerTable.setSpacingAfter(8);

        // Izquierda
        PdfPCell leftCell = new PdfPCell();
        leftCell.setBorder(PdfPCell.NO_BORDER);
        leftCell.setPadding(0);
        Paragraph empresaNombre = new Paragraph(empresa.getRazonSocial() != null ? empresa.getRazonSocial() : "SOPORTE COMSOFT", FONT_TITLE);
        empresaNombre.setSpacingAfter(2);
        leftCell.addElement(empresaNombre);
        String ruc = empresa.getRuc() != null ? empresa.getRuc() : "";
        String direccion = empresa.getDireccionMatriz() != null ? empresa.getDireccionMatriz() : "Amaguaña - Quito, Ecuador";
        String telefono = empresa.getTelefono() != null ? empresa.getTelefono() : "";
        String correo = empresa.getCorreoElectronico() != null ? empresa.getCorreoElectronico() : "";
        String infoLine = "RUC: " + ruc;
        Paragraph infoP = new Paragraph(infoLine, FONT_SUB);
        infoP.setSpacingAfter(1);
        leftCell.addElement(infoP);
        Paragraph dirP = new Paragraph(direccion, FONT_SUB);
        dirP.setSpacingAfter(1);
        leftCell.addElement(dirP);
        String telCorreo = telefono + (correo != null && !correo.isBlank() ? " · " + correo : "");
        Paragraph telP = new Paragraph(telCorreo, FONT_SUB);
        leftCell.addElement(telP);
        headerTable.addCell(leftCell);

        // Derecha
        PdfPCell rightCell = new PdfPCell();
        rightCell.setBorder(PdfPCell.NO_BORDER);
        rightCell.setPadding(0);
        rightCell.setHorizontalAlignment(Element.ALIGN_RIGHT);

        // Badge ROL DE PAGOS
        PdfPTable badgeTable = new PdfPTable(1);
        badgeTable.setWidthPercentage(40);
        badgeTable.setHorizontalAlignment(Element.ALIGN_RIGHT);
        PdfPCell badgeCell = new PdfPCell(new Phrase("ROL DE PAGOS", FONT_BADGE));
        badgeCell.setBackgroundColor(COLOR_GREEN);
        badgeCell.setHorizontalAlignment(Element.ALIGN_CENTER);
        badgeCell.setPadding(4);
        badgeCell.setBorder(PdfPCell.NO_BORDER);
        badgeTable.addCell(badgeCell);
        rightCell.addElement(badgeTable);

        Paragraph periodoP = new Paragraph(periodoMes, FONT_PERIOD);
        periodoP.setAlignment(Element.ALIGN_RIGHT);
        periodoP.setSpacingBefore(4);
        periodoP.setSpacingAfter(2);
        rightCell.addElement(periodoP);

        String emitido = "Emitido: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        Paragraph emitidoP = new Paragraph(emitido, FONT_SMALL_GRAY);
        emitidoP.setAlignment(Element.ALIGN_RIGHT);
        emitidoP.setSpacingAfter(4);
        rightCell.addElement(emitidoP);

        // Badge estado
        PdfPTable estadoTable = new PdfPTable(1);
        estadoTable.setWidthPercentage(50);
        estadoTable.setHorizontalAlignment(Element.ALIGN_RIGHT);
        String estadoTexto = (estado != null ? estado : "PROCESADO").toUpperCase();
        if ("PAGADO".equals(estadoTexto)) estadoTexto = "PAGADO";
        else estadoTexto = "CONTABILIZADO";
        PdfPCell estadoCell = new PdfPCell(new Phrase(estadoTexto, FONT_BADGE_SOFT));
        estadoCell.setBackgroundColor(COLOR_GREEN_LIGHT);
        estadoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
        estadoCell.setPadding(3);
        estadoCell.setBorder(PdfPCell.NO_BORDER);
        estadoTable.addCell(estadoCell);
        rightCell.addElement(estadoTable);

        headerTable.addCell(rightCell);
        document.add(headerTable);

        // Línea separadora inferior
        PdfPTable lineTable = new PdfPTable(1);
        lineTable.setWidthPercentage(100);
        lineTable.setSpacingAfter(12);
        PdfPCell lineCell = new PdfPCell();
        lineCell.setBorder(PdfPCell.NO_BORDER);
        lineCell.setBorderWidthBottom(1);
        lineCell.setBorderColorBottom(COLOR_LINE);
        lineCell.setFixedHeight(1);
        lineTable.addCell(lineCell);
        document.add(lineTable);

        // ========== 2. TARJETAS DE DATOS ==========
        PdfPTable dataCardsTable = new PdfPTable(3);
        dataCardsTable.setWidthPercentage(100);
        dataCardsTable.setWidths(new float[]{48.5f, 3f, 48.5f});
        dataCardsTable.setSpacingAfter(10);

        // Tarjeta Izquierda - COLABORADOR
        PdfPCell cardLeft = new PdfPCell();
        cardLeft.setBorderColor(COLOR_BORDER);
        cardLeft.setBorderWidth(1);
        cardLeft.setPadding(10);
        Paragraph cardTitleLeft = new Paragraph("COLABORADOR", FONT_CARD_TITLE);
        cardTitleLeft.setSpacingAfter(6);
        cardLeft.addElement(cardTitleLeft);
        Paragraph nombreP = new Paragraph(empleadoNombre != null ? empleadoNombre : "—", FONT_NAME_BOLD);
        nombreP.setSpacingAfter(4);
        cardLeft.addElement(nombreP);
        Paragraph cedulaP = new Paragraph("Cédula: " + (empleadoCedula != null ? empleadoCedula : "—"), FONT_LABEL);
        cedulaP.setSpacingAfter(2);
        cardLeft.addElement(cedulaP);
        Paragraph cargoP = new Paragraph("Cargo: " + (cargo != null ? cargo : "—"), FONT_LABEL);
        cardLeft.addElement(cargoP);
        dataCardsTable.addCell(cardLeft);

        // Espacio
        PdfPCell spacerCell = new PdfPCell();
        spacerCell.setBorder(PdfPCell.NO_BORDER);
        dataCardsTable.addCell(spacerCell);

        // Tarjeta Derecha - PERÍODO LABORAL
        PdfPCell cardRight = new PdfPCell();
        cardRight.setBorderColor(COLOR_BORDER);
        cardRight.setBorderWidth(1);
        cardRight.setPadding(10);
        Paragraph cardTitleRight = new Paragraph("PERÍODO LABORAL", FONT_CARD_TITLE);
        cardTitleRight.setSpacingAfter(6);
        cardRight.addElement(cardTitleRight);
        Paragraph diasP = new Paragraph("Días trabajados: 30", FONT_LABEL);
        diasP.setSpacingAfter(2);
        cardRight.addElement(diasP);
        Paragraph fechaIngP = new Paragraph("Fecha de ingreso: " + fechaIngreso, FONT_LABEL);
        fechaIngP.setSpacingAfter(2);
        cardRight.addElement(fechaIngP);
        Paragraph sueldoBaseP = new Paragraph("Sueldo base mensual: $ " + formatoMoneda(sueldoBase), FONT_LABEL);
        cardRight.addElement(sueldoBaseP);
        dataCardsTable.addCell(cardRight);

        document.add(dataCardsTable);

        // ========== 3. BLOQUE DE INGRESOS Y DESCUENTOS ==========
        PdfPTable ingresosDescTable = new PdfPTable(3);
        ingresosDescTable.setWidthPercentage(100);
        ingresosDescTable.setWidths(new float[]{48.5f, 3f, 48.5f});
        ingresosDescTable.setSpacingAfter(10);

        // Tarjeta Ingresos
        PdfPCell ingresosCard = new PdfPCell();
        ingresosCard.setBorderColor(COLOR_BORDER);
        ingresosCard.setBorderWidth(1);
        ingresosCard.setPadding(10);
        Paragraph ingresosTitle = new Paragraph("INGRESOS", FONT_CARD_TITLE);
        ingresosTitle.setSpacingAfter(6);
        ingresosCard.addElement(ingresosTitle);

        addFilaIngreso(ingresosCard, "Sueldo del período", sueldoGanado);
        if (horasExtras.compareTo(BigDecimal.ZERO) > 0) {
            addFilaIngreso(ingresosCard, "Horas extras / Otros ingresos gravados", horasExtras);
        }
        if (decimoTercero.compareTo(BigDecimal.ZERO) > 0) {
            addFilaIngreso(ingresosCard, "Décimo tercero", decimoTercero);
        }
        if (decimoCuarto.compareTo(BigDecimal.ZERO) > 0) {
            addFilaIngreso(ingresosCard, "Décimo cuarto", decimoCuarto);
        }
        if (fondosReserva.compareTo(BigDecimal.ZERO) > 0) {
            addFilaIngreso(ingresosCard, "Fondos de reserva", fondosReserva);
        }

        // Línea divisoria + total
        PdfPTable totalIngTable = new PdfPTable(2);
        totalIngTable.setWidthPercentage(100);
        PdfPCell totalIngLabelCell = new PdfPCell(new Phrase("Total de ingresos", FONT_TOTAL));
        totalIngLabelCell.setBorder(PdfPCell.NO_BORDER);
        totalIngLabelCell.setBorderWidthTop(1);
        totalIngLabelCell.setBorderColorTop(COLOR_LINE);
        totalIngLabelCell.setPaddingTop(4);
        totalIngTable.addCell(totalIngLabelCell);
        PdfPCell totalIngValCell = new PdfPCell(new Phrase("$ " + formatoMoneda(totalIngresos), FONT_TOTAL));
        totalIngValCell.setBorder(PdfPCell.NO_BORDER);
        totalIngValCell.setBorderWidthTop(1);
        totalIngValCell.setBorderColorTop(COLOR_LINE);
        totalIngValCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totalIngValCell.setPaddingTop(4);
        totalIngTable.addCell(totalIngValCell);
        ingresosCard.addElement(totalIngTable);

        ingresosDescTable.addCell(ingresosCard);

        // Espacio
        PdfPCell spacer2 = new PdfPCell();
        spacer2.setBorder(PdfPCell.NO_BORDER);
        ingresosDescTable.addCell(spacer2);

        // Tarjeta Descuentos
        PdfPCell descCard = new PdfPCell();
        descCard.setBorderColor(COLOR_BORDER);
        descCard.setBorderWidth(1);
        descCard.setPadding(10);
        Paragraph descTitle = new Paragraph("DESCUENTOS", FONT_CARD_TITLE);
        descTitle.setSpacingAfter(6);
        descCard.addElement(descTitle);

        addFilaDescuento(descCard, "Aporte personal IESS (9,45%)", aportePersonalIess);
        addFilaDescuento(descCard, "Retención de impuesto a la renta", BigDecimal.ZERO);
        if (anticipos.compareTo(BigDecimal.ZERO) > 0) {
            addFilaDescuento(descCard, "Anticipos / Otros descuentos", anticipos);
        }

        // Línea divisoria + total
        PdfPTable totalDescTable = new PdfPTable(2);
        totalDescTable.setWidthPercentage(100);
        PdfPCell totalDescLabelCell = new PdfPCell(new Phrase("Total de descuentos", FONT_TOTAL));
        totalDescLabelCell.setBorder(PdfPCell.NO_BORDER);
        totalDescLabelCell.setBorderWidthTop(1);
        totalDescLabelCell.setBorderColorTop(COLOR_LINE);
        totalDescLabelCell.setPaddingTop(4);
        totalDescTable.addCell(totalDescLabelCell);
        PdfPCell totalDescValCell = new PdfPCell(new Phrase("$ " + formatoMoneda(totalEgresos), FONT_TOTAL));
        totalDescValCell.setBorder(PdfPCell.NO_BORDER);
        totalDescValCell.setBorderWidthTop(1);
        totalDescValCell.setBorderColorTop(COLOR_LINE);
        totalDescValCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totalDescValCell.setPaddingTop(4);
        totalDescTable.addCell(totalDescValCell);
        descCard.addElement(totalDescTable);

        ingresosDescTable.addCell(descCard);

        document.add(ingresosDescTable);

        // ========== 4. BANNER NETO A PAGAR ==========
        PdfPTable netoWrapper = new PdfPTable(1);
        netoWrapper.setWidthPercentage(48.5f);
        netoWrapper.setHorizontalAlignment(Element.ALIGN_RIGHT);
        netoWrapper.setSpacingAfter(10);

        PdfPTable netoTable = new PdfPTable(2);
        netoTable.setWidthPercentage(100);
        PdfPCell netoLabelCell = new PdfPCell(new Phrase("NETO A PAGAR", FONT_NETO_LABEL));
        netoLabelCell.setBackgroundColor(COLOR_DARK);
        netoLabelCell.setBorder(PdfPCell.NO_BORDER);
        netoLabelCell.setPadding(8);
        netoTable.addCell(netoLabelCell);
        PdfPCell netoValCell = new PdfPCell(new Phrase("$ " + formatoMoneda(liquidoAPagar), FONT_NETO_VALUE));
        netoValCell.setBackgroundColor(COLOR_DARK);
        netoValCell.setBorder(PdfPCell.NO_BORDER);
        netoValCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        netoValCell.setPadding(8);
        netoTable.addCell(netoValCell);
        netoWrapper.addCell(netoTable);
        document.add(netoWrapper);

        // ========== 5. TARJETA PROVISIONES Y APORTES DEL EMPLEADOR ==========
        PdfPTable provCard = new PdfPTable(1);
        provCard.setWidthPercentage(100);
        provCard.setSpacingAfter(12);

        PdfPCell provCell = new PdfPCell();
        provCell.setBorderColor(COLOR_BORDER);
        provCell.setBorderWidth(1);
        provCell.setPadding(10);

        Paragraph provTitle = new Paragraph("PROVISIONES Y APORTES DEL EMPLEADOR", FONT_CARD_TITLE);
        provTitle.setSpacingAfter(8);
        provCell.addElement(provTitle);

        // Encabezado tabla
        PdfPTable provHeaderTable = new PdfPTable(2);
        provHeaderTable.setWidthPercentage(100);
        PdfPCell provHeaderConcepto = new PdfPCell(new Phrase("CONCEPTO", FONT_TABLE_HEADER));
        provHeaderConcepto.setBackgroundColor(COLOR_BG_SOFT);
        provHeaderConcepto.setBorder(PdfPCell.NO_BORDER);
        provHeaderConcepto.setBorderWidthBottom(1);
        provHeaderConcepto.setBorderColorBottom(COLOR_LINE);
        provHeaderConcepto.setPadding(4);
        provHeaderTable.addCell(provHeaderConcepto);
        PdfPCell provHeaderValor = new PdfPCell(new Phrase("VALOR", FONT_TABLE_HEADER));
        provHeaderValor.setBackgroundColor(COLOR_BG_SOFT);
        provHeaderValor.setBorder(PdfPCell.NO_BORDER);
        provHeaderValor.setBorderWidthBottom(1);
        provHeaderValor.setBorderColorBottom(COLOR_LINE);
        provHeaderValor.setHorizontalAlignment(Element.ALIGN_RIGHT);
        provHeaderValor.setPadding(4);
        provHeaderTable.addCell(provHeaderValor);
        provCell.addElement(provHeaderTable);

        // Filas
        addFilaProvision(provCell, "Aporte patronal IESS (11,15%)", aportePatronalIess);
        addFilaProvision(provCell, "Contribución IECE y SECAP (1%)", ieceSecap);
        addFilaProvision(provCell, "Fondo de reserva (8,33%)", fondosReservaProvision);
        addFilaProvision(provCell, "Décimo tercero (provisión 1/12)", provisionDt);
        addFilaProvision(provCell, "Décimo cuarto (provisión 1/12 del SBU)", provisionDc);

        // Total
        PdfPTable provTotalTable = new PdfPTable(2);
        provTotalTable.setWidthPercentage(100);
        PdfPCell provTotalLabel = new PdfPCell(new Phrase("Costo total para el empleador", FONT_TOTAL));
        provTotalLabel.setBorder(PdfPCell.NO_BORDER);
        provTotalLabel.setBorderWidthTop(1);
        provTotalLabel.setBorderColorTop(COLOR_LINE);
        provTotalLabel.setPaddingTop(4);
        provTotalTable.addCell(provTotalLabel);
        PdfPCell provTotalVal = new PdfPCell(new Phrase("$ " + formatoMoneda(costoTotalEmpleador), FONT_TOTAL));
        provTotalVal.setBorder(PdfPCell.NO_BORDER);
        provTotalVal.setBorderWidthTop(1);
        provTotalVal.setBorderColorTop(COLOR_LINE);
        provTotalVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
        provTotalVal.setPaddingTop(4);
        provTotalTable.addCell(provTotalVal);
        provCell.addElement(provTotalTable);

        provCard.addCell(provCell);
        document.add(provCard);

        // ========== 6. FIRMAS Y PIE DE PÁGINA ==========
        PdfPTable firmaTable = new PdfPTable(2);
        firmaTable.setWidthPercentage(100);
        firmaTable.setSpacingBefore(20);

        PdfPCell empFirma = new PdfPCell();
        empFirma.setBorder(PdfPCell.NO_BORDER);
        Paragraph empLine = new Paragraph("____________________________", FONT_VALUE);
        empLine.setAlignment(Element.ALIGN_CENTER);
        empFirma.addElement(empLine);
        empFirma.addElement(new Paragraph(" ", FONT_FIRMA));
        Paragraph empLabel = new Paragraph("Firma del empleador", FONT_FIRMA);
        empLabel.setAlignment(Element.ALIGN_CENTER);
        empFirma.addElement(empLabel);
        firmaTable.addCell(empFirma);

        PdfPCell trabFirma = new PdfPCell();
        trabFirma.setBorder(PdfPCell.NO_BORDER);
        Paragraph trabLine = new Paragraph("____________________________", FONT_VALUE);
        trabLine.setAlignment(Element.ALIGN_CENTER);
        trabFirma.addElement(trabLine);
        trabFirma.addElement(new Paragraph(" ", FONT_FIRMA));
        Paragraph trabLabel = new Paragraph("Recibí conforme — " + (empleadoNombre != null ? empleadoNombre : ""), FONT_FIRMA);
        trabLabel.setAlignment(Element.ALIGN_CENTER);
        trabFirma.addElement(trabLabel);
        firmaTable.addCell(trabFirma);
        document.add(firmaTable);

        // Nota legal
        document.add(new Paragraph(" "));
        Paragraph footer = new Paragraph(
                "Documento de control interno. Los valores son referenciales y deben conciliarse con el SBU vigente, " +
                "la normativa del IESS y la situación particular de cada trabajador (fondos de reserva, décimos, " +
                "retenciones de renta y descuentos autorizados).", FONT_FOOTER);
        footer.setAlignment(Element.ALIGN_CENTER);
        document.add(footer);

        document.close();
        return baos.toByteArray();
    }

    // ---------- Helpers ----------

    private void addFilaIngreso(PdfPCell cell, String concepto, BigDecimal valor) {
        PdfPTable t = new PdfPTable(2);
        t.setWidthPercentage(100);
        PdfPCell c1 = new PdfPCell(new Phrase(concepto, FONT_LABEL));
        c1.setBorder(PdfPCell.NO_BORDER);
        c1.setPadding(2);
        t.addCell(c1);
        PdfPCell c2 = new PdfPCell(new Phrase("$ " + formatoMoneda(valor), FONT_VALUE));
        c2.setBorder(PdfPCell.NO_BORDER);
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setPadding(2);
        t.addCell(c2);
        cell.addElement(t);
    }

    private void addFilaDescuento(PdfPCell cell, String concepto, BigDecimal valor) {
        PdfPTable t = new PdfPTable(2);
        t.setWidthPercentage(100);
        PdfPCell c1 = new PdfPCell(new Phrase(concepto, FONT_LABEL));
        c1.setBorder(PdfPCell.NO_BORDER);
        c1.setPadding(2);
        t.addCell(c1);
        PdfPCell c2 = new PdfPCell(new Phrase("$ " + formatoMoneda(valor), FONT_VALUE));
        c2.setBorder(PdfPCell.NO_BORDER);
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setPadding(2);
        t.addCell(c2);
        cell.addElement(t);
    }

    private void addFilaProvision(PdfPCell cell, String concepto, BigDecimal valor) {
        PdfPTable t = new PdfPTable(2);
        t.setWidthPercentage(100);
        PdfPCell c1 = new PdfPCell(new Phrase(concepto, FONT_LABEL));
        c1.setBorder(PdfPCell.NO_BORDER);
        c1.setBorderWidthBottom(0.5f);
        c1.setBorderColorBottom(COLOR_LINE);
        c1.setPadding(4);
        t.addCell(c1);
        PdfPCell c2 = new PdfPCell(new Phrase("$ " + formatoMoneda(valor), FONT_VALUE));
        c2.setBorder(PdfPCell.NO_BORDER);
        c2.setBorderWidthBottom(0.5f);
        c2.setBorderColorBottom(COLOR_LINE);
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setPadding(4);
        t.addCell(c2);
        cell.addElement(t);
    }

    private String formatoMoneda(Object valor) {
        if (valor == null) return "0.00";
        BigDecimal bd;
        if (valor instanceof BigDecimal) bd = (BigDecimal) valor;
        else bd = new BigDecimal(valor.toString());
        return bd.setScale(2, BigDecimal.ROUND_HALF_UP).toString();
    }
}
