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
import com.taller.serviciotecnico.model.AbonoFactura;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.repository.AbonoFacturaRepository;
import com.taller.serviciotecnico.repository.CuotaCreditoRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class CarteraPdfService {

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

	private final FacturaRepository facturaRepository;
	private final AbonoFacturaRepository abonoRepository;
	private final CuotaCreditoRepository cuotaRepository;
	private final ResourceLoader resourceLoader;

	@Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
	@Value("${taller.ruc:0000000000000}") private String ruc;
	@Value("${taller.direccion-matriz:Amaguaña - Quito, Ecuador}") private String direccionMatriz;
	@Value("${taller.direccion-establecimiento:Amaguaña - Quito, Ecuador}") private String direccionEstablecimiento;
	@Value("${taller.telefono:593984463249}") private String telefono;
	@Value("${taller.whatsapp:593984463249}") private String whatsapp;

	public CarteraPdfService(FacturaRepository facturaRepository, AbonoFacturaRepository abonoRepository,
                             CuotaCreditoRepository cuotaRepository, ResourceLoader resourceLoader) {
		this.facturaRepository = facturaRepository;
		this.abonoRepository = abonoRepository;
		this.cuotaRepository = cuotaRepository;
		this.resourceLoader = resourceLoader;
	}

	public byte[] generarAbono(Long abonoId) {
		AbonoFactura abono = abonoRepository.findById(abonoId)
				.orElseThrow(() -> new IllegalArgumentException("Abono no encontrado: " + abonoId));
		Factura f = abono.getFactura();
		if (f == null) throw new IllegalArgumentException("Abono sin factura asociada");

		List<com.taller.serviciotecnico.model.CuotaCredito> cuotas = cuotaRepository.findByFacturaIdOrderByNumeroCuotaAsc(f.getId());
		long cuotasTotal = cuotas.size();
		long cuotasPagadas = cuotas.stream()
				.filter(c -> c.getEstadoCuota() != null
						&& ("PAGADA".equals(c.getEstadoCuota()) || "PARCIAL".equals(c.getEstadoCuota())))
				.count();

		BigDecimal totalCredito = f.getTotalConInteres() != null ? f.getTotalConInteres() : f.getTotalFactura();
		BigDecimal totalPagado = f.getMontoPagado() != null ? f.getMontoPagado() : BigDecimal.ZERO;
		BigDecimal saldoPendiente = f.getSaldoPendiente() != null ? f.getSaldoPendiente() : BigDecimal.ZERO;

		try {
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			Document doc = new Document(PageSize.A5, 22, 22, 22, 22);
			PdfWriter writer = PdfWriter.getInstance(doc, baos);
			doc.open();

			// ---------- Bloque Superior (2 columnas: 52% Izquierda / 48% Derecha) ----------
			PdfPTable top = new PdfPTable(2);
			top.setWidthPercentage(100);
			top.setWidths(new float[]{52f, 48f});
			top.setSpacingAfter(6);

			// Izquierda: Logo + datos del taller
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
			Image logo = cargarLogo(120, 50);
			if (logo != null) {
				logoCell.addElement(logo);
			} else {
				Paragraph monograma = new Paragraph(iniciales(nombre), fnt(true, false, 20, AZUL));
				monograma.setAlignment(Element.ALIGN_CENTER);
				logoCell.addElement(monograma);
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
			dt.addElement(new Paragraph(nombre, fnt(true, false, 10, NEGRO)));
			dt.addElement(linea("R.U.C.: " + ruc, 8, GRIS, false));
			dt.addElement(linea("Dirección: " + direccionEstablecimiento, 8, GRIS, false));
			dt.addElement(linea("Teléfono: " + telefono, 8, GRIS, false));
			datosTaller.addCell(dt);
			colIzq.addElement(datosTaller);
			top.addCell(colIzq);

			// Derecha: Recuadro de Documento
			PdfPCell colDer = new PdfPCell();
			colDer.setBorderWidth(0.5f);
			colDer.setBorderColor(BORDE);
			colDer.setPadding(6);

			Paragraph tipoDoc = new Paragraph("RECIBO DE ABONO", fnt(true, false, 14, NEGRO));
			tipoDoc.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(tipoDoc);

			Paragraph num = new Paragraph("No. " + String.format("%05d", abono.getId()), fnt(true, false, 11, AZUL));
			num.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(num);

			colDer.addElement(lineaCentrada("FECHA Y HORA: " + abono.getFechaAbono().format(FMT_FECHA_HORA), 7.5f));
			colDer.addElement(lineaCentrada("COMPROBANTE INTERNO DE CAJA", 7.5f));
			top.addCell(colDer);

			doc.add(top);

			// ---------- Recuadro de Datos del Cliente y Factura Referencia (100% ancho) ----------
			PdfPTable cliente = new PdfPTable(2);
			cliente.setWidthPercentage(100);
			cliente.setWidths(new float[]{1f, 1f});
			cliente.setSpacingBefore(4);

			PdfPCell c1 = new PdfPCell();
			c1.setBorderWidth(0.5f);
			c1.setBorderColor(BORDE);
			c1.setPadding(5);
			c1.addElement(new Paragraph("Cliente:", fnt(true, false, 8, NEGRO)));
			c1.addElement(new Paragraph(f.getCliente() != null ? f.getCliente().getNombre() : "-", fnt(false, false, 8, NEGRO)));
			cliente.addCell(c1);

			PdfPCell c2 = new PdfPCell();
			c2.setBorderWidth(0.5f);
			c2.setBorderColor(BORDE);
			c2.setPadding(5);
			c2.addElement(new Paragraph("Cédula / RUC:", fnt(true, false, 8, NEGRO)));
			c2.addElement(new Paragraph(f.getCliente() != null ? f.getCliente().getNumeroIdentificacion() : "-", fnt(false, false, 8, NEGRO)));
			cliente.addCell(c2);

			PdfPCell c3 = new PdfPCell();
			c3.setBorderWidth(0.5f);
			c3.setBorderColor(BORDE);
			c3.setPadding(5);
			c3.addElement(new Paragraph("Factura Ref.:", fnt(true, false, 8, NEGRO)));
			c3.addElement(new Paragraph(f.getNumeroFacturaCompleto(), fnt(false, false, 8, NEGRO)));
			cliente.addCell(c3);

			PdfPCell c4 = new PdfPCell();
			c4.setBorderWidth(0.5f);
			c4.setBorderColor(BORDE);
			c4.setPadding(5);
			c4.addElement(new Paragraph("Fecha Factura:", fnt(true, false, 8, NEGRO)));
			c4.addElement(new Paragraph(f.getFechaEmision() != null ? f.getFechaEmision().format(FMT_FECHA) : "-", fnt(false, false, 8, NEGRO)));
			cliente.addCell(c4);

			doc.add(cliente);
			doc.add(espacio());

			// ---------- Tabla de Detalle del Abono Recibido ----------
			PdfPTable tabla = new PdfPTable(4);
			tabla.setWidthPercentage(100);
			tabla.setWidths(new float[]{34f, 22f, 16f, 28f});
			tabla.setSpacingBefore(4);

			String[] cols = {"Concepto", "Forma de Pago", "N° Comprobante / Ref.", "Monto Abonado"};
			for (String col : cols) {
				PdfPCell hc = new PdfPCell(new Paragraph(col, fnt(true, false, 8, Color.WHITE)));
				hc.setBackgroundColor(HEADER);
				hc.setPadding(3);
				hc.setBorderWidth(0.5f);
				hc.setBorderColor(BORDE);
				hc.setHorizontalAlignment(Element.ALIGN_CENTER);
				tabla.addCell(hc);
			}

			String concepto = "Abono a crédito de factura " + f.getNumeroFacturaCompleto();
			String formaPago = nombreFormaPago(abono.getFormaPagoSri());
			String comprobante = abono.getNumeroComprobante() != null ? abono.getNumeroComprobante() : "-";
			String monto = formatMoney(abono.getMontoAbono());

			tabla.addCell(celdaValor(concepto, false, false));
			tabla.addCell(celdaValor(formaPago, false, true));
			tabla.addCell(celdaValor(comprobante, false, true));
			PdfPCell montoCell = celdaValor(monto, true, true);
			tabla.addCell(montoCell);

			doc.add(tabla);
			doc.add(espacio());

			// ---------- Bloque Inferior (55% Izquierda / 45% Derecha) ----------
			PdfPTable bottom = new PdfPTable(2);
			bottom.setWidthPercentage(100);
			bottom.setWidths(new float[]{55f, 45f});

			// Izquierda: Observaciones y Firmas
			PdfPCell colIzqInf = new PdfPCell();
			colIzqInf.setBorder(0);
			colIzqInf.setPadding(0);

			PdfPTable obs = new PdfPTable(1);
			obs.setWidthPercentage(100);
			obs.addCell(encabezado("Observaciones y Firmas", 1));
			obs.addCell(celdaSinBorde("Progreso de cuotas: " + cuotasPagadas + " de " + cuotasTotal + " cuotas pagadas", false, 8, NEGRO));
			obs.addCell(celdaSinBorde("Abono registrado el " + abono.getFechaAbono().format(FMT_FECHA_HORA), false, 8, NEGRO));
			obs.addCell(celdaSinBorde("Recibí Conforme (Caja):", false, 8, NEGRO));
			obs.addCell(celdaSinBorde("_______________________________", false, 8, NEGRO));
			obs.addCell(celdaSinBorde("Firma del Cliente:", false, 8, NEGRO));
			obs.addCell(celdaSinBorde("_______________________________", false, 8, NEGRO));
			colIzqInf.addElement(obs);
			bottom.addCell(colIzqInf);

			// Derecha: Resumen del Crédito
			PdfPCell colDerInf = new PdfPCell();
			colDerInf.setBorder(0);
			colDerInf.setPadding(0);

			PdfPTable resumen = new PdfPTable(2);
			resumen.setWidthPercentage(100);
			resumen.setSpacingBefore(4);
			resumen.addCell(encabezado("Resumen del Crédito", 2));
			addFilaResumen(resumen, "TOTAL CRÉDITO", formatMoney(totalCredito));
			addFilaResumen(resumen, "TOTAL PAGADO A LA FECHA", formatMoney(totalPagado));
			PdfPCell saldoLabel = new PdfPCell(new Paragraph("SALDO PENDIENTE ACTUAL", fnt(true, false, 8, NEGRO)));
			saldoLabel.setBorderWidth(0.5f);
			saldoLabel.setBorderColor(BORDE);
			saldoLabel.setPadding(3);
			saldoLabel.setBackgroundColor(CLARO);
			resumen.addCell(saldoLabel);
			PdfPCell saldoVal = new PdfPCell(new Paragraph(formatMoney(saldoPendiente), fnt(true, false, 8, NEGRO)));
			saldoVal.setBorderWidth(0.5f);
			saldoVal.setBorderColor(BORDE);
			saldoVal.setPadding(3);
			saldoVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
			saldoVal.setBackgroundColor(CLARO);
			resumen.addCell(saldoVal);
			colDerInf.addElement(resumen);
			bottom.addCell(colDerInf);

			doc.add(bottom);
			doc.add(espacio());

			// ---------- Pie de página ----------
			Paragraph footer = new Paragraph("Comprobante generado por Soporte COMSOFT - Conserve este recibo como respaldo de su abono.",
					fnt(false, false, 7, GRIS));
			footer.setAlignment(Element.ALIGN_CENTER);
			doc.add(footer);

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de abono: " + e.getMessage(), e);
		}
	}

	private static BaseFont cargarFuente(String ruta) {
		try (InputStream is = CarteraPdfService.class.getResourceAsStream(ruta)) {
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

	private String formatMoney(BigDecimal v) {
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

	private static String nombreFormaPago(String sri) {
		if (sri == null) return "Efectivo";
		return switch (sri) {
			case "19" -> "Tarjeta Crédito";
			case "16" -> "Tarjeta Débito";
			case "20" -> "Transferencia / Otros";
			default -> "Efectivo";
		};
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

	private static PdfPCell celdaSinBorde(String texto, boolean negrita, float size, Color color) {
		PdfPCell c = new PdfPCell(new Paragraph(texto, fnt(negrita, false, size, color)));
		c.setBorder(0);
		c.setPadding(2);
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

	private static void addFilaResumen(PdfPTable tabla, String label, String valor) {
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
		p.setSpacingBefore(2);
		p.setSpacingAfter(2);
		return p;
	}
}
