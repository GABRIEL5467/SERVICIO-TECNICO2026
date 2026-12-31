package com.taller.serviciotecnico.ventas.notascredito.pdf;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.Barcode128;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.ColumnText;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.taller.serviciotecnico.ventas.notascredito.model.NotaCredito;
import com.taller.serviciotecnico.ventas.notascredito.model.NotaCreditoItem;
import com.taller.serviciotecnico.ventas.notascredito.repository.NotaCreditoRepository;
import com.taller.serviciotecnico.pdf.PdfEstilosHelper;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.Factura;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;

@Service
public class NotaCreditoPdfService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Color BORDE = new Color(0x33, 0x41, 0x55);
    private static final Color GRIS = new Color(0x64, 0x74, 0x8b);
    private static final Color NEGRO = new Color(0x0f, 0x17, 0x2a);
    private static final Color AZUL = new Color(0x1d, 0x4e, 0xd8);
    private static final Color HEADER = new Color(0x1e, 0x29, 0x3b);
    private static final Color CLARO = new Color(0xf8, 0xfa, 0xfc);

    private static final BaseFont FONT_NORMAL = cargarFuente("/fonts/arial.ttf");
    private static final BaseFont FONT_BOLD = cargarFuente("/fonts/arialbd.ttf");

    private final NotaCreditoRepository repo;
    private final ResourceLoader resourceLoader;

    @Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
    @Value("${taller.razon-social:Soporte COMSOFT}") private String razonSocial;
    @Value("${taller.ruc:0000000000000}") private String ruc;
    @Value("${taller.direccion:Direccion}") private String direccion;
    @Value("${taller.direccion-matriz:Amaguaña - Quito, Ecuador}") private String direccionMatriz;
    @Value("${taller.direccion-establecimiento:Amaguaña - Quito, Ecuador}") private String direccionEstablecimiento;
    @Value("${taller.telefono:593984463249}") private String telefono;
    @Value("${taller.correo:correo@taller.com}") private String correo;
    @Value("${taller.obligado-contabilidad:SI}") private String obligadoContabilidad;
    @Value("${taller.regimen-fiscal:CONTRIBUYENTE REGIMEN RIMPE}") private String regimenFiscal;
    @Value("${taller.ambiente:PRODUCCIÓN}") private String ambiente;

    public NotaCreditoPdfService(NotaCreditoRepository repo, ResourceLoader resourceLoader) {
        this.repo = repo;
        this.resourceLoader = resourceLoader;
    }

    @Transactional(readOnly = true)
    public byte[] generar(Long notaCreditoId) {
        NotaCredito nc = repo.findById(notaCreditoId).orElseThrow(() -> new IllegalArgumentException("Nota de crédito no encontrada"));
        Factura facturaModificada = nc.getFacturaModificada();
        Cliente cliente = facturaModificada != null ? facturaModificada.getCliente() : null;
        List<NotaCreditoItem> items = nc.getItems() != null ? nc.getItems() : List.of();
        try {
            Document doc = new Document(PageSize.A4, 25, 25, 25, 25);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            PdfWriter writer = PdfWriter.getInstance(doc, baos);
            writer.setPageEvent(new PiePagina(FONT_NORMAL));
            doc.open();

            PdfPTable top = new PdfPTable(2);
            top.setWidthPercentage(100);
            top.setWidths(new float[]{48f, 52f});
            top.setSpacingAfter(6);

            PdfPCell colIzq = new PdfPCell();
            colIzq.setBorder(0);
            colIzq.setPadding(0);

            PdfPTable logoBox = new PdfPTable(1);
            logoBox.setWidthPercentage(100);
            PdfPCell logoCell = new PdfPCell();
            logoCell.setBorderWidth(0.5f);
            logoCell.setBorderColor(BORDE);
            logoCell.setPadding(6);
            logoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
            Image logo = cargarLogo(150, 60);
            if (logo != null) {
                logoCell.addElement(logo);
            } else {
                Paragraph monograma = new Paragraph(iniciales(razonSocial), fnt(true, false, 24, PdfEstilosHelper.PRIMARY));
                monograma.setAlignment(Element.ALIGN_CENTER);
                logoCell.addElement(monograma);
                Paragraph nom = new Paragraph(razonSocial, fnt(true, false, 8, PdfEstilosHelper.DARK));
                nom.setAlignment(Element.ALIGN_CENTER);
                logoCell.addElement(nom);
            }
            logoBox.addCell(logoCell);
            colIzq.addElement(logoBox);

            PdfPTable datosTaller = new PdfPTable(1);
            datosTaller.setWidthPercentage(100);
            datosTaller.setSpacingBefore(4);
            PdfPCell dt = new PdfPCell();
            dt.setBorderWidth(0.5f);
            dt.setBorderColor(BORDE);
            dt.setPadding(6);
            dt.addElement(new Paragraph(Objects.requireNonNullElse(razonSocial, ""), fnt(true, false, 10, PdfEstilosHelper.DARK)));
            dt.addElement(linea("Matriz: " + Objects.requireNonNullElse(direccionMatriz, ""), 8, PdfEstilosHelper.DARK, false));
            dt.addElement(linea("Establecimiento: " + Objects.requireNonNullElse(direccionEstablecimiento, ""), 8, PdfEstilosHelper.DARK, false));
            dt.addElement(linea("TELF: " + Objects.requireNonNullElse(telefono, ""), 8, PdfEstilosHelper.DARK, false));
            dt.addElement(linea("OBLIGADO A LLEVAR CONTABILIDAD: " + Objects.requireNonNullElse(obligadoContabilidad, ""), 8, PdfEstilosHelper.DARK, false));
            Paragraph reg = new Paragraph(Objects.requireNonNullElse(regimenFiscal, ""), fnt(true, false, 8, PdfEstilosHelper.DARK));
            reg.setSpacingBefore(2);
            dt.addElement(reg);
            datosTaller.addCell(dt);
            colIzq.addElement(datosTaller);
            top.addCell(colIzq);

            PdfPCell colDer = new PdfPCell();
            colDer.setBorderWidth(0.5f);
            colDer.setBorderColor(BORDE);
            colDer.setPadding(6);

            Paragraph rucP = new Paragraph("R.U.C.: " + Objects.requireNonNullElse(ruc, ""), fnt(true, false, 11, PdfEstilosHelper.DARK));
            rucP.setAlignment(Element.ALIGN_CENTER);
            colDer.addElement(rucP);

            Paragraph tipoDoc = new Paragraph("NOTA DE CRÉDITO", fnt(true, false, 14, PdfEstilosHelper.DARK));
            tipoDoc.setAlignment(Element.ALIGN_CENTER);
            colDer.addElement(tipoDoc);

            Paragraph num = new Paragraph("No. " + Objects.requireNonNullElse(nc.getNumeroFormateado(), "-"), fnt(true, false, 11, AZUL));
            num.setAlignment(Element.ALIGN_CENTER);
            colDer.addElement(num);

            colDer.addElement(lineaCentrada("NÚMERO DE AUTORIZACIÓN", 7.5f));
            String autorizacion = nc.getNumeroAutorizacionSri() != null && !nc.getNumeroAutorizacionSri().isBlank()
                    ? nc.getNumeroAutorizacionSri()
                    : "PENDIENTE DE AUTORIZACIÓN SRI";
            Paragraph autNum = new Paragraph(autorizacion, fnt(false, false, 7.5f, PdfEstilosHelper.DARK));
            autNum.setAlignment(Element.ALIGN_CENTER);
            colDer.addElement(autNum);

            PdfPTable amb = new PdfPTable(4);
            amb.setWidthPercentage(100);
            amb.setWidths(new float[]{1, 1, 1, 1});
            amb.addCell(celdaSinBorde("AMBIENTE:", true, 7.5f, PdfEstilosHelper.DARK));
            amb.addCell(celdaSinBorde(Objects.requireNonNullElse(ambiente, ""), false, 7.5f, PdfEstilosHelper.DARK));
            amb.addCell(celdaSinBorde("EMISIÓN:", true, 7.5f, PdfEstilosHelper.DARK));
            amb.addCell(celdaSinBorde("NORMAL", false, 7.5f, PdfEstilosHelper.DARK));
            colDer.addElement(amb);

            PdfPTable claveTable = new PdfPTable(1);
            claveTable.setWidthPercentage(100);
            PdfPCell claveCell = new PdfPCell(new Paragraph("CLAVE DE ACCESO", fnt(true, false, 7.5f, PdfEstilosHelper.DARK)));
            claveCell.setBorder(0);
            claveCell.setPadding(0);
            claveCell.setPaddingTop(4);
            claveCell.setPaddingBottom(6f);
            claveCell.setHorizontalAlignment(Element.ALIGN_CENTER);
            claveTable.addCell(claveCell);
            colDer.addElement(claveTable);

            try {
                Barcode128 barcode = new Barcode128();
                barcode.setCodeType(Barcode128.CODE128);
                barcode.setCode(claveParaBarcode(nc));
                barcode.setBarHeight(26f);
                barcode.setSize(7f);
                barcode.setFont(FONT_NORMAL);
                barcode.setTextAlignment(Element.ALIGN_CENTER);
                Image barcodeImg = barcode.createImageWithBarcode(writer.getDirectContent(), Color.BLACK, Color.BLACK);
                barcodeImg.scaleToFit(250f, 40f);
                barcodeImg.setAlignment(Element.ALIGN_CENTER);
                colDer.addElement(barcodeImg);
            } catch (Exception e) {
                Paragraph fallback = new Paragraph(Objects.requireNonNullElse(nc.getClaveAccesoSri(), ""), fnt(false, false, 6.5f, PdfEstilosHelper.DARK));
                fallback.setAlignment(Element.ALIGN_CENTER);
                colDer.addElement(fallback);
            }
            top.addCell(colDer);
            doc.add(top);

            // ---- Comprobante que se modifica ----
            PdfPTable mod = new PdfPTable(2);
            mod.setWidthPercentage(100);
            mod.setSpacingBefore(6);
            mod.addCell(encabezado("Comprobante que se modifica", 2));
            mod.addCell(celdaSinBorde("Tipo de comprobante:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("FACTURA", false, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("Establecimiento:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde(facturaModificada != null ? Objects.requireNonNullElse(facturaModificada.getEstablecimiento(), "-") : "-", false, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("Punto de emisión:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde(facturaModificada != null ? Objects.requireNonNullElse(facturaModificada.getPuntoEmision(), "-") : "-", false, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("Secuencial:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde(facturaModificada != null ? Objects.requireNonNullElse(facturaModificada.getSecuencial(), "-") : "-", false, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("Número de factura:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde(facturaModificada != null ? Objects.requireNonNullElse(facturaModificada.getNumeroFacturaCompleto(), "-") : "-", false, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde("Fecha de emisión factura:", true, 8, PdfEstilosHelper.DARK));
            mod.addCell(celdaSinBorde(facturaModificada != null && facturaModificada.getFechaEmision() != null
                            ? facturaModificada.getFechaEmision().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                            : "-", false, 8, PdfEstilosHelper.DARK));
            doc.add(mod);
            doc.add(espacio());

            // ---- Cliente ----
            PdfPTable clienteTable = new PdfPTable(1);
            clienteTable.setWidthPercentage(100);
            clienteTable.setSpacingBefore(4);
            PdfPCell cc = new PdfPCell();
            cc.setBorderWidth(0.5f);
            cc.setBorderColor(BORDE);
            cc.setPadding(5);
            cc.addElement(new Paragraph("Nombre / Razón Social: " + (cliente != null && cliente.getNombre() != null ? cliente.getNombre() : "-"), fnt(false, false, 9, PdfEstilosHelper.DARK)));
            PdfPTable fila2 = new PdfPTable(3);
            fila2.setWidthPercentage(100);
            fila2.setWidths(new float[]{2.2f, 1.4f, 1.4f});
            fila2.addCell(celdaSinBorde("Identificación: " + (cliente != null ? tipoIdentificacion(cliente) : "-"), false, 8, PdfEstilosHelper.DARK));
            fila2.addCell(celdaSinBorde("Fecha NC: " + (nc.getFechaEmision() != null ? nc.getFechaEmision().format(FMT) : "-"), false, 8, PdfEstilosHelper.DARK));
            fila2.addCell(celdaSinBorde("Motivo: " + Objects.requireNonNullElse(nc.getMotivo(), "-"), false, 8, PdfEstilosHelper.DARK));
            cc.addElement(fila2);
            clienteTable.addCell(cc);
            doc.add(clienteTable);
            doc.add(espacio());

            // ---- Tabla de ítems ----
            PdfPTable tabla = new PdfPTable(6);
            tabla.setWidthPercentage(100);
            tabla.setWidths(new float[]{12f, 10f, 44f, 12f, 10f, 12f});
            tabla.setSpacingBefore(4);
            String[] cols = {"Código", "Cantidad", "Descripción", "Precio Unitario", "Desc.", "Precio Total"};
            for (String col : cols) {
                PdfPCell hc = new PdfPCell(new Paragraph(col, fnt(true, false, 8, Color.WHITE)));
                hc.setBackgroundColor(HEADER);
                hc.setPadding(3);
                hc.setBorderWidth(0.5f);
                hc.setBorderColor(BORDE);
                hc.setHorizontalAlignment(Element.ALIGN_CENTER);
                tabla.addCell(hc);
            }
            for (NotaCreditoItem d : items) {
                tabla.addCell(celdaValor(d.getCodigoProducto() != null ? d.getCodigoProducto() : "-", false, false));
                PdfPCell cant = celdaValor(fmt2(d.getCantidad()), false, true);
                cant.setHorizontalAlignment(Element.ALIGN_CENTER);
                tabla.addCell(cant);
                String nombreProducto = d.getDescripcion();
                if (nombreProducto == null || nombreProducto.isBlank()) nombreProducto = "-";
                PdfPCell desc = new PdfPCell();
                desc.setBorderWidth(0.5f);
                desc.setBorderColor(BORDE);
                desc.setPadding(3);
                desc.setVerticalAlignment(Element.ALIGN_TOP);
                desc.addElement(new Paragraph(nombreProducto, fnt(false, false, 8.5f, Color.BLACK)));
                String series = d.getSeriesImeisDevueltos();
                if (series != null && !series.isBlank()) {
                    desc.addElement(new Paragraph("S/N - IMEI devuelto: " + series, fnt(false, false, 7.5f, GRIS)));
                }
                tabla.addCell(desc);
                tabla.addCell(celdaValor(fmt(d.getPrecioUnitario()), false, true));
                tabla.addCell(celdaValor(fmt(d.getSubtotal().subtract(d.getValorIva())), false, true));
                tabla.addCell(celdaValor(fmt(d.getSubtotal()), false, true));
            }
            doc.add(tabla);
            doc.add(espacio());

            // ---- Totales ----
            PdfPTable bottom = new PdfPTable(2);
            bottom.setWidthPercentage(100);
            bottom.setWidths(new float[]{54f, 46f});

            PdfPCell colIzqInf = new PdfPCell();
            colIzqInf.setBorder(0);
            colIzqInf.setPadding(0);

            PdfPTable infoAd = new PdfPTable(2);
            infoAd.setWidthPercentage(100);
            infoAd.addCell(encabezado("Información Adicional", 2));
            infoAd.addCell(celdaSinBorde("Dirección:", true, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde(Objects.requireNonNullElse(direccionEstablecimiento, ""), false, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde("Teléfono:", true, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde(Objects.requireNonNullElse(telefono, ""), false, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde("Email:", true, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde(Objects.requireNonNullElse(correo, ""), false, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde("Motivo de la nota:", true, 8, PdfEstilosHelper.DARK));
            infoAd.addCell(celdaSinBorde(Objects.requireNonNullElse(nc.getMotivo(), ""), false, 8, PdfEstilosHelper.DARK));
            colIzqInf.addElement(infoAd);
            bottom.addCell(colIzqInf);

            PdfPCell colDerInf = new PdfPCell();
            colDerInf.setBorder(0);
            colDerInf.setPadding(0);

            PdfPTable tot = new PdfPTable(2);
            tot.setWidthPercentage(100);
            tot.setWidths(new float[]{2, 1});
            addFilaTotal(tot, "SUBTOTAL IVA 15%", fmt(nz(nc.getSubtotal15())));
            addFilaTotal(tot, "SUBTOTAL IVA 0%", fmt(nz(nc.getSubtotal0())));
            addFilaTotal(tot, "IVA 15%", fmt(nz(nc.getValorIva15())));
            addFilaTotal(tot, "TOTAL NOTA DE CRÉDITO", fmt(nz(nc.getTotal())));
            PdfPCell totLabel = new PdfPCell(new Paragraph("TOTAL", fnt(true, false, 10, PdfEstilosHelper.DARK)));
            totLabel.setBorderWidth(0.5f);
            totLabel.setBorderColor(BORDE);
            totLabel.setPadding(3);
            totLabel.setBackgroundColor(CLARO);
            tot.addCell(totLabel);
            PdfPCell totVal = new PdfPCell(new Paragraph(fmt(nz(nc.getTotal())), fnt(true, false, 10, PdfEstilosHelper.DARK)));
            totVal.setBorderWidth(0.5f);
            totVal.setBorderColor(BORDE);
            totVal.setPadding(3);
            totVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totVal.setBackgroundColor(CLARO);
            tot.addCell(totVal);
            colDerInf.addElement(tot);
            bottom.addCell(colDerInf);

            doc.add(bottom);

            doc.close();
            byte[] pdfBytes = baos.toByteArray();
            if (pdfBytes.length == 0) {
                throw new RuntimeException("El PDF generado está vacío");
            }
            return pdfBytes;
        } catch (Exception e) {
            throw new RuntimeException("Error generando PDF de nota de crédito: " + e.getMessage(), e);
        }
    }

    private static class PiePagina extends PdfPageEventHelper {
        private final BaseFont font;
        PiePagina(BaseFont font) { this.font = font; }
        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            PdfContentByte cb = writer.getDirectContent();
            Font f = font != null ? new Font(font, 6.5f, Font.NORMAL, GRIS)
                    : new Font(Font.HELVETICA, 6.5f, Font.NORMAL, GRIS);
            ColumnText.showTextAligned(cb, Element.ALIGN_CENTER,
                    new Phrase("Comprobante de venta electrónico generado por Sistema de Gestión y Facturación Técnica - SRI Ecuador - codDoc 04", f),
                    PageSize.A4.getWidth() / 2f, 12f, 0);
        }
    }

    private static BaseFont cargarFuente(String ruta) {
        try (InputStream is = NotaCreditoPdfService.class.getResourceAsStream(ruta)) {
            if (is == null) return null;
            byte[] datos = is.readAllBytes();
            return BaseFont.createFont(ruta, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, BaseFont.CACHED, datos, null);
        } catch (Exception e) {
            return null;
        }
    }

    private static Font fnt(boolean negrita, boolean cursiva, float size, Color color) {
        int style = Font.NORMAL;
        if (negrita && cursiva) style = Font.BOLD | Font.ITALIC;
        else if (negrita) style = Font.BOLD;
        else if (cursiva) style = Font.ITALIC;
        BaseFont bf = FONT_NORMAL;
        if (bf == null) {
            try { bf = BaseFont.createFont(); } catch (Exception e) { return new Font(Font.HELVETICA, size, style, color); }
        }
        return new Font(bf, size, style, color);
    }

    private String claveParaBarcode(NotaCredito nc) {
        String clave = nc.getClaveAccesoSri();
        if (clave == null || clave.isBlank()) {
            clave = "";
        }
        clave = clave.replaceAll("\\s+", "");
        if (clave.length() == 49) return clave;
        if (clave.length() > 49) return clave.substring(clave.length() - 49);
        StringBuilder sb = new StringBuilder(clave);
        while (sb.length() < 49) sb.insert(0, "0");
        return sb.toString();
    }

    private Image cargarLogo(int ancho, int alto) {
        String[] rutas = new String[]{"classpath:static/logo.png", "classpath:logo.png"};
        for (String r : rutas) {
            if (r == null) continue;
            try {
                Resource res = resourceLoader.getResource(r);
                if (res.exists()) {
                    try (InputStream is = res.getInputStream()) {
                        byte[] datos = is.readAllBytes();
                        Image img = Image.getInstance(datos);
                        img.scaleToFit(ancho, alto);
                        return img;
                    }
                }
            } catch (Exception ignored) { }
        }
        return null;
    }

    private static String iniciales(String texto) {
        if (texto == null || texto.isBlank()) return "TC";
        String[] partes = texto.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String p : partes) {
            if (!p.isEmpty()) sb.append(p.charAt(0));
            if (sb.length() >= 2) break;
        }
        return sb.length() > 0 ? sb.toString().toUpperCase() : "TC";
    }

    private static BigDecimal nz(BigDecimal v) { return v != null ? v : BigDecimal.ZERO; }

    private static String fmt(BigDecimal v) {
        return (v != null ? v : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private static String fmt2(Object v) {
        if (v == null) return "0";
        return String.valueOf(v);
    }

    private static String tipoIdentificacion(com.taller.serviciotecnico.model.Cliente c) {
        if (c == null) return "-";
        String t = c.getTipoIdentificacion();
        String num = c.getNumeroIdentificacion() != null ? c.getNumeroIdentificacion() : "-";
        if (t == null) return num;
        return switch (t) {
            case "04" -> "Cédula: " + num;
            case "05" -> "RUC: " + num;
            case "07" -> "Consumidor Final: " + num;
            case "08" -> "Pasaporte: " + num;
            default -> t + ": " + num;
        };
    }

    private PdfPCell encabezado(String texto, int colspan) {
        PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(true, false, 8, Color.WHITE)));
        c.setBackgroundColor(HEADER);
        c.setPadding(3);
        c.setBorderWidth(0.5f);
        c.setBorderColor(BORDE);
        c.setHorizontalAlignment(Element.ALIGN_CENTER);
        if (colspan > 1) c.setColspan(colspan);
        return c;
    }

    private PdfPCell celdaSinBorde(String texto, boolean negrita, float size, Color color) {
        PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(negrita, false, size, color)));
        c.setBorder(0);
        c.setPadding(2);
        return c;
    }

    private PdfPCell celdaValor(String texto, boolean negrita, boolean derecha) {
        PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(negrita, false, 8, NEGRO)));
        c.setBorderWidth(0.5f);
        c.setBorderColor(BORDE);
        c.setPadding(2);
        if (derecha) c.setHorizontalAlignment(Element.ALIGN_RIGHT);
        return c;
    }

    private void addFilaTotal(PdfPTable tabla, String label, String valor) {
        PdfPCell l = new PdfPCell(new Paragraph(label, fnt(false, false, 8, NEGRO)));
        l.setBorderWidth(0.5f);
        l.setBorderColor(BORDE);
        l.setPadding(2);
        tabla.addCell(l);
        PdfPCell v = new PdfPCell(new Paragraph(valor, fnt(false, false, 8, NEGRO)));
        v.setBorderWidth(0.5f);
        v.setBorderColor(BORDE);
        v.setPadding(2);
        v.setHorizontalAlignment(Element.ALIGN_RIGHT);
        tabla.addCell(v);
    }

    private Paragraph espacio() {
        Paragraph p = new Paragraph(" ", fnt(false, false, 8, Color.WHITE));
        p.setSpacingBefore(2);
        p.setSpacingAfter(2);
        return p;
    }

    private Paragraph linea(String texto, float size, Color color, boolean negrita) {
        Paragraph p = new Paragraph(texto, fnt(negrita, false, size, color));
        p.setSpacingAfter(1);
        return p;
    }

    private Paragraph lineaCentrada(String texto, float size) {
        Paragraph p = new Paragraph(texto, fnt(true, false, size, PdfEstilosHelper.DARK));
        p.setAlignment(Element.ALIGN_CENTER);
        p.setSpacingBefore(4);
        p.setSpacingAfter(1);
        return p;
    }
}
