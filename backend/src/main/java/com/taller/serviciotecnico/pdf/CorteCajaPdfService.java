package com.taller.serviciotecnico.pdf;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.taller.serviciotecnico.service.CarteraService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class CorteCajaPdfService {

	private static final DateTimeFormatter FMT_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
	private static final DateTimeFormatter FMT_FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
	private static final NumberFormat MONEDA = NumberFormat.getCurrencyInstance(new Locale("en", "US"));

	private static final Color BORDE = new Color(0x33, 0x41, 0x55);
	private static final Color GRIS = new Color(0x64, 0x74, 0x8b);
	private static final Color NEGRO = new Color(0x0f, 0x17, 0x2a);
	private static final Color AZUL = new Color(0x1d, 0x4e, 0xd8);
	private static final Color HEADER = new Color(0x1e, 0x29, 0x3b);
	private static final Color CLARO = new Color(0xf8, 0xfa, 0xfc);

	private static final BaseFont FONT_NORMAL = cargarFuente("/fonts/arial.ttf");
	private static final BaseFont FONT_BOLD = cargarFuente("/fonts/arialbd.ttf");
	private static final BaseFont FONT_ITALIC = cargarFuente("/fonts/ariali.ttf");
	private static final BaseFont FONT_BOLD_ITALIC = cargarFuente("/fonts/arialbi.ttf");

	private final ResourceLoader resourceLoader;

	@Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
	@Value("${taller.ruc:0000000000000}") private String ruc;
	@Value("${taller.direccion-establecimiento:Amaguaña - Quito, Ecuador}") private String direccionEstablecimiento;
	@Value("${taller.telefono:593984463249}") private String telefono;

	public CorteCajaPdfService(ResourceLoader resourceLoader) {
		this.resourceLoader = resourceLoader;
	}

	public byte[] generar(LocalDate fecha, CarteraService.CorteCaja corte, BigDecimal efectivoContado, BigDecimal diferencia, String observaciones) {
		String usuarioCierre = usuarioActual();
		try {
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
			PdfWriter.getInstance(doc, baos);
			doc.open();

			// ---------- Encabezado ----------
			PdfPTable top = new PdfPTable(2);
			top.setWidthPercentage(100);
			top.setWidths(new float[]{52f, 48f});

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
			Image logo = cargarLogo(140, 55);
			if (logo != null) {
				logoCell.addElement(logo);
			} else {
				Paragraph mono = new Paragraph(iniciales(nombre), fnt(true, false, 22, AZUL));
				mono.setAlignment(Element.ALIGN_CENTER);
				logoCell.addElement(mono);
			}
			logoBox.addCell(logoCell);
			colIzq.addElement(logoBox);

			PdfPTable datosTaller = new PdfPTable(1);
			datosTaller.setWidthPercentage(100);
			PdfPCell dt = new PdfPCell();
			dt.setBorderWidth(0.5f);
			dt.setBorderColor(BORDE);
			dt.setPadding(6);
			dt.addElement(new Paragraph(nombre, fnt(true, false, 10, NEGRO)));
			dt.addElement(linea("R.U.C.: " + ruc, 8, GRIS, false));
			dt.addElement(linea("Dirección: " + direccionEstablecimiento, 8, GRIS, false));
			dt.addElement(linea("Teléfono: " + telefono, 8, GRIS, false));
			datosTaller.addCell(dt);
			colIzq.addElement(datosTaller);
			top.addCell(colIzq);

			PdfPCell colDer = new PdfPCell();
			colDer.setBorderWidth(0.5f);
			colDer.setBorderColor(BORDE);
			colDer.setPadding(6);

			Paragraph tipoDoc = new Paragraph("CIERRE DE CAJA - CORTE DIARIO", fnt(true, false, 14, NEGRO));
			tipoDoc.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(tipoDoc);

			colDer.addElement(lineaCentrada("Fecha del corte: " + fecha.format(FMT_FECHA), 8f));
			colDer.addElement(lineaCentrada("Usuario que cierra: " + usuarioCierre, 8f));
			colDer.addElement(lineaCentrada("Hora de cierre: " + LocalDateTimeNow().format(DateTimeFormatter.ofPattern("HH:mm:ss")), 8f));
			top.addCell(colDer);

			doc.add(top);
			doc.add(espacio());

			// ---------- Resumen de Recaudación ----------
			PdfPTable resumen = new PdfPTable(4);
			resumen.setWidthPercentage(100);
			resumen.setWidths(new float[]{25f, 25f, 25f, 25f});
			resumen.setSpacingBefore(4);

			resumen.addCell(celdaMetrica("TOTAL EFECTIVO", formatMoney(corte.totalEfectivo()), HEADER, Color.WHITE));
			resumen.addCell(celdaMetrica("TOTAL TRANSFERENCIAS", formatMoney(corte.totalTransferencias()), HEADER, Color.WHITE));
			resumen.addCell(celdaMetrica("TOTAL TARJETAS", formatMoney(corte.totalTarjetas()), HEADER, Color.WHITE));
			resumen.addCell(celdaMetrica("TOTAL GENERAL RECAUDADO", formatMoney(corte.totalGeneral()), AZUL, Color.WHITE));
			doc.add(resumen);
			doc.add(espacio());

			// ---------- Resultado del Arqueo ----------
			PdfPTable arqueo = new PdfPTable(3);
			arqueo.setWidthPercentage(100);
			arqueo.setWidths(new float[]{34f, 33f, 33f});
			arqueo.addCell(encabezado("Resultado del Arqueo Físico", 3));

			Color difBg = diferencia != null && diferencia.compareTo(BigDecimal.ZERO) > 0
					? new Color(0xfef3c7) : (diferencia != null && diferencia.compareTo(BigDecimal.ZERO) < 0
					? new Color(0xfecaca) : new Color(0xd1fae5));
			Color difTxt = diferencia != null && diferencia.compareTo(BigDecimal.ZERO) > 0
					? new Color(0x92400e) : (diferencia != null && diferencia.compareTo(BigDecimal.ZERO) < 0
					? new Color(0x991b1b) : new Color(0x065f46));

			arqueo.addCell(celdaValor("Esperado: " + formatMoney(corte.efectivoNetoEsperadoEnGaveta()), false, false));
			arqueo.addCell(celdaValor("Contado: " + formatMoney(efectivoContado), false, false));
			PdfPCell difCell = new PdfPCell(new Paragraph(formatMoney(diferencia), fnt(true, false, 9, difTxt)));
			difCell.setBorderWidth(0.5f);
			difCell.setBorderColor(BORDE);
			difCell.setPadding(3);
			difCell.setBackgroundColor(difBg);
			difCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
			arqueo.addCell(difCell);

			doc.add(arqueo);
			doc.add(espacio());

			// ---------- Tabla de Movimientos ----------
			PdfPTable tabla = new PdfPTable(7);
			tabla.setWidthPercentage(100);
			tabla.setWidths(new float[]{15f, 20f, 16f, 16f, 15f, 10f, 8f});
			tabla.setSpacingBefore(4);

			String[] cols = {"Tipo", "Referencia", "Cliente", "Monto", "Método", "Comp.", "Banco"};
			for (String col : cols) {
				PdfPCell hc = new PdfPCell(new Paragraph(col, fnt(true, false, 8, Color.WHITE)));
				hc.setBackgroundColor(HEADER);
				hc.setPadding(3);
				hc.setBorderWidth(0.5f);
				hc.setBorderColor(BORDE);
				hc.setHorizontalAlignment(Element.ALIGN_CENTER);
				tabla.addCell(hc);
			}
			if (corte.transacciones() != null) {
				for (CarteraService.Transaccion t : corte.transacciones()) {
					tabla.addCell(celdaValor(t.tipo(), false, false));
					tabla.addCell(celdaValor(t.referencia(), false, false));
					tabla.addCell(celdaValor(t.cliente(), false, false));
					tabla.addCell(celdaValor(formatMoney(t.monto()), false, true));
					tabla.addCell(celdaValor(t.metodoPago(), false, false));
					tabla.addCell(celdaValor(t.numeroComprobante() != null ? t.numeroComprobante() : "-", false, false));
					tabla.addCell(celdaValor(t.banco() != null ? t.banco() : "-", false, false));
				}
				if (corte.transacciones().isEmpty()) {
					PdfPCell empty = new PdfPCell(new Paragraph("Sin transacciones en la fecha seleccionada", fnt(false, false, 8, GRIS)));
					empty.setColspan(7);
					empty.setHorizontalAlignment(Element.ALIGN_CENTER);
					empty.setPadding(6);
					tabla.addCell(empty);
				}
			}
			doc.add(tabla);
			doc.add(espacio());

			// ---------- Gastos Operativos del Día ----------
			if (corte.listaGastosDelDia() != null && !corte.listaGastosDelDia().isEmpty()) {
				PdfPTable gastosTabla = new PdfPTable(4);
				gastosTabla.setWidthPercentage(100);
				gastosTabla.setWidths(new float[]{28f, 32f, 20f, 20f});
				gastosTabla.setSpacingBefore(4);
				gastosTabla.addCell(encabezado("Gastos Operativos del Día", 4));
				for (CarteraService.GastoDelDia g : corte.listaGastosDelDia()) {
					gastosTabla.addCell(celdaValor(g.categoria(), false, false));
					gastosTabla.addCell(celdaValor(g.descripcion() != null ? g.descripcion() : "-", false, false));
					gastosTabla.addCell(celdaValor(g.metodoPago(), false, false));
					gastosTabla.addCell(celdaValor(formatMoney(g.monto()), false, true));
				}
				PdfPCell totalG = new PdfPCell(new Paragraph("Total gastos efectivo: " + formatMoney(corte.totalGastosEfectivo()), fnt(true, false, 8, NEGRO)));
				totalG.setColspan(4);
				totalG.setPadding(3);
				gastosTabla.addCell(totalG);
				doc.add(gastosTabla);
				doc.add(espacio());
			}

			// ---------- Observaciones ----------
			if (observaciones != null && !observaciones.isBlank()) {
				PdfPTable obsTable = new PdfPTable(1);
				obsTable.setWidthPercentage(100);
				PdfPCell obsCell = new PdfPCell();
				obsCell.setBorderWidth(0.5f);
				obsCell.setBorderColor(BORDE);
				obsCell.setPadding(6);
				obsCell.addElement(new Paragraph("Observaciones de Cierre:", fnt(true, false, 8, NEGRO)));
				obsCell.addElement(new Paragraph(observaciones, fnt(false, false, 8, NEGRO)));
				obsTable.addCell(obsCell);
				doc.add(obsTable);
				doc.add(espacio());
			}

			// ---------- Firmas ----------
			PdfPTable firmas = new PdfPTable(2);
			firmas.setWidthPercentage(100);
			firmas.setWidths(new float[]{50f, 50f});

			PdfPCell firma1 = new PdfPCell();
			firma1.setBorder(0);
			firma1.setPaddingTop(30);
			firma1.addElement(new Paragraph("_______________________________", fnt(false, false, 8, NEGRO)));
			firma1.addElement(espacio());
			firma1.addElement(new Paragraph("Entregado por Cajero", fnt(false, false, 8, NEGRO)));
			firmas.addCell(firma1);

			PdfPCell firma2 = new PdfPCell();
			firma2.setBorder(0);
			firma2.setPaddingTop(30);
			firma2.addElement(new Paragraph("_______________________________", fnt(false, false, 8, NEGRO)));
			firma2.addElement(espacio());
			firma2.addElement(new Paragraph("Recibido por Administrador", fnt(false, false, 8, NEGRO)));
			firmas.addCell(firma2);

			doc.add(firmas);
			doc.add(espacio());

			Paragraph footer = new Paragraph("Comprobante generado por Soporte COMSOFT - Conserve este cierre de caja como respaldo de recaudación.",
					fnt(false, false, 7, GRIS));
			footer.setAlignment(Element.ALIGN_CENTER);
			doc.add(footer);

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de cierre de caja: " + e.getMessage(), e);
		}
	}

	private static BaseFont cargarFuente(String ruta) {
		try (InputStream is = CorteCajaPdfService.class.getResourceAsStream(ruta)) {
			if (is == null) return null;
			byte[] datos = is.readAllBytes();
			return BaseFont.createFont(ruta, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, BaseFont.CACHED, datos, null);
		} catch (Exception e) {
			return null;
		}
	}

	private static Font fnt(boolean negrita, boolean cursiva, float size, Color color) {
		BaseFont bf;
		int style;
		if (negrita && cursiva) {
			bf = FONT_BOLD_ITALIC;
			style = Font.BOLD | Font.ITALIC;
		} else if (negrita) {
			bf = FONT_BOLD;
			style = Font.BOLD;
		} else if (cursiva) {
			bf = FONT_ITALIC;
			style = Font.ITALIC;
		} else {
			bf = FONT_NORMAL;
			style = Font.NORMAL;
		}
		if (bf == null) {
			try {
				bf = BaseFont.createFont();
			} catch (Exception e) {
				return new Font(Font.HELVETICA, size, style, color);
			}
		}
		return new Font(bf, size, Font.NORMAL, color);
	}

	private static String formatMoney(BigDecimal v) {
		if (v == null) v = BigDecimal.ZERO;
		return "$ " + v.setScale(2, RoundingMode.HALF_UP).toPlainString();
	}

	private Image cargarLogo(int ancho, int alto) {
		String[] rutas = new String[]{"classpath:static/logo.png", "classpath:logo.png"};
		for (String r : rutas) {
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
			} catch (Exception ignored) {
			}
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

	private static PdfPCell celdaMetrica(String label, String valor, Color bg, Color txtColor) {
		PdfPCell c = new PdfPCell();
		c.setBorderWidth(0.5f);
		c.setBorderColor(BORDE);
		c.setPadding(6);
		c.setBackgroundColor(bg);
		c.addElement(new Paragraph(label, fnt(true, false, 7, txtColor)));
		c.addElement(espacio());
		c.addElement(new Paragraph(valor, fnt(true, false, 10, txtColor)));
		return c;
	}

	private static PdfPCell encabezado(String texto, int colspan) {
		PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(true, false, 8, Color.WHITE)));
		c.setBackgroundColor(HEADER);
		c.setPadding(3);
		c.setBorderWidth(0.5f);
		c.setBorderColor(BORDE);
		c.setHorizontalAlignment(Element.ALIGN_CENTER);
		if (colspan > 1) c.setColspan(colspan);
		return c;
	}

	private static PdfPCell celdaValor(String texto, boolean negrita, boolean derecha) {
		PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(negrita, false, 8, NEGRO)));
		c.setBorderWidth(0.5f);
		c.setBorderColor(BORDE);
		c.setPadding(2);
		if (derecha) c.setHorizontalAlignment(Element.ALIGN_RIGHT);
		return c;
	}

	private static Paragraph espacio() {
		Paragraph p = new Paragraph(" ", fnt(false, false, 8, Color.WHITE));
		p.setSpacingBefore(2);
		p.setSpacingAfter(2);
		return p;
	}

	private static Paragraph linea(String texto, float size, Color color, boolean negrita) {
		Paragraph p = new Paragraph(texto, fnt(negrita, false, size, color));
		p.setSpacingAfter(1);
		return p;
	}

	private static Paragraph lineaCentrada(String texto, float size) {
		Paragraph p = new Paragraph(texto, fnt(true, false, size, NEGRO));
		p.setAlignment(Element.ALIGN_CENTER);
		p.setSpacingBefore(1);
		p.setSpacingAfter(1);
		return p;
	}

	private static String usuarioActual() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth != null && auth.getPrincipal() != null && auth.isAuthenticated()) {
			return auth.getName();
		}
		return "Sistema";
	}

	private java.time.LocalDateTime LocalDateTimeNow() {
		return java.time.LocalDateTime.now();
	}
}
