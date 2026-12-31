package com.taller.serviciotecnico.facturacion;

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
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.FacturaDetalle;
import com.taller.serviciotecnico.model.Repuesto;
import com.taller.serviciotecnico.pdf.PdfEstilosHelper;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.RepuestoRepository;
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

@Service
public class FacturaPdfService {

	private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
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

	private final FacturaRepository repo;
	private final RepuestoRepository repuestoRepository;
	private final ResourceLoader resourceLoader;

	@Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
	@Value("${taller.razon-social:Soporte COMSOFT}") private String razonSocial;
	@Value("${taller.ruc:0000000000000}") private String ruc;
	@Value("${taller.direccion:Direccion}") private String direccion;
	@Value("${taller.direccion-matriz:Amaguaña - Quito, Ecuador}") private String direccionMatriz;
	@Value("${taller.direccion-establecimiento:Amaguaña - Quito, Ecuador}") private String direccionEstablecimiento;
	@Value("${taller.telefono:593984463249}") private String telefono;
	@Value("${taller.whatsapp:593984463249}") private String whatsapp;
	@Value("${taller.correo:correo@taller.com}") private String correo;
	@Value("${taller.obligado-contabilidad:SI}") private String obligadoContabilidad;
	@Value("${taller.regimen-fiscal:CONTRIBUYENTE REGIMEN RIMPE}") private String regimenFiscal;
	@Value("${taller.ambiente:PRODUCCIÓN}") private String ambiente;
	@Value("${taller.logo:logo.png}") private String logoRuta;

	public FacturaPdfService(FacturaRepository repo, RepuestoRepository repuestoRepository, ResourceLoader resourceLoader) {
		this.repo = repo;
		this.repuestoRepository = repuestoRepository;
		this.resourceLoader = resourceLoader;
	}

	@Transactional(readOnly = true)
	public byte[] generar(Long facturaId) {
		Factura f = repo.findById(facturaId).orElseThrow(() -> new IllegalArgumentException("Factura no encontrada"));
		List<FacturaDetalle> detalles = f.getDetalles() != null ? f.getDetalles() : List.of();
		String clave = claveParaBarcode(f);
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
			dt.addElement(new Paragraph(razonSocial, fnt(true, false, 10, PdfEstilosHelper.DARK)));
			dt.addElement(linea("Matriz: " + direccionMatriz, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("Establecimiento: " + direccionEstablecimiento, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("TELF: " + telefono, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("OBLIGADO A LLEVAR CONTABILIDAD: " + obligadoContabilidad, 8, PdfEstilosHelper.DARK, false));
			Paragraph reg = new Paragraph(regimenFiscal, fnt(true, false, 8, PdfEstilosHelper.DARK));
			reg.setSpacingBefore(2);
			dt.addElement(reg);
			datosTaller.addCell(dt);
			colIzq.addElement(datosTaller);
			top.addCell(colIzq);

			PdfPCell colDer = new PdfPCell();
			colDer.setBorderWidth(0.5f);
			colDer.setBorderColor(BORDE);
			colDer.setPadding(6);

			Paragraph rucP = new Paragraph("R.U.C.: " + ruc, fnt(true, false, 11, PdfEstilosHelper.DARK));
			rucP.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(rucP);

			Paragraph tipoDoc = new Paragraph("FACTURA", fnt(true, false, 14, PdfEstilosHelper.DARK));
			tipoDoc.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(tipoDoc);

			Paragraph num = new Paragraph("No. " + f.getNumeroFacturaFormateado(), fnt(true, false, 11, AZUL));
			num.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(num);

			colDer.addElement(lineaCentrada("NÚMERO DE AUTORIZACIÓN", 7.5f));
			String autorizacion = f.getNumeroAutorizacionSri() != null && !f.getNumeroAutorizacionSri().isBlank()
					? f.getNumeroAutorizacionSri()
					: "PENDIENTE DE AUTORIZACIÓN SRI";
			Paragraph autNum = new Paragraph(autorizacion, fnt(false, false, 7.5f, PdfEstilosHelper.DARK));
			autNum.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(autNum);

			PdfPTable amb = new PdfPTable(4);
			amb.setWidthPercentage(100);
			amb.setWidths(new float[]{1, 1, 1, 1});
			amb.addCell(celdaSinBorde("AMBIENTE:", true, 7.5f, PdfEstilosHelper.DARK));
			amb.addCell(celdaSinBorde(ambiente, false, 7.5f, PdfEstilosHelper.DARK));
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
				barcode.setCode(clave);
				barcode.setBarHeight(26f);
				barcode.setSize(7f);
				barcode.setFont(FONT_NORMAL);
				barcode.setTextAlignment(Element.ALIGN_CENTER);
				Image barcodeImg = barcode.createImageWithBarcode(writer.getDirectContent(), Color.BLACK, Color.BLACK);
				barcodeImg.scaleToFit(250f, 40f);
				barcodeImg.setAlignment(Element.ALIGN_CENTER);
				PdfPCell barcodeCell = new PdfPCell();
				barcodeCell.setBorder(0);
				barcodeCell.setPadding(0);
				barcodeCell.setPaddingTop(8f);
				barcodeCell.setHorizontalAlignment(Element.ALIGN_CENTER);
				barcodeCell.addElement(barcodeImg);
				colDer.addElement(barcodeCell);
			} catch (Exception e) {
				Paragraph fallback = new Paragraph(clave, fnt(false, false, 6.5f, PdfEstilosHelper.DARK));
				fallback.setAlignment(Element.ALIGN_CENTER);
				colDer.addElement(fallback);
			}
			top.addCell(colDer);

			doc.add(top);

			PdfPTable cliente = new PdfPTable(1);
			cliente.setWidthPercentage(100);
			cliente.setSpacingBefore(4);
			PdfPCell cc = new PdfPCell();
			cc.setBorderWidth(0.5f);
			cc.setBorderColor(BORDE);
			cc.setPadding(5);
			cc.addElement(new Paragraph("Nombre / Razón Social: " + nombreCliente(f), fnt(false, false, 9, PdfEstilosHelper.DARK)));
			PdfPTable fila2 = new PdfPTable(3);
			fila2.setWidthPercentage(100);
			fila2.setWidths(new float[]{2.2f, 1.4f, 1.4f});
			fila2.addCell(celdaSinBorde("Identificación: " + tipoIdentificacion(f.getCliente()), false, 8, PdfEstilosHelper.DARK));
			fila2.addCell(celdaSinBorde("Fecha Emisión: " + fechaEmision(f), false, 8, PdfEstilosHelper.DARK));
			fila2.addCell(celdaSinBorde("Orden Ref.: " + ordenRef(f), false, 8, PdfEstilosHelper.DARK));
			cc.addElement(fila2);
			cliente.addCell(cc);
			doc.add(cliente);
			doc.add(espacio());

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
			for (FacturaDetalle d : detalles) {
				tabla.addCell(celdaValor(d.getCodigoProducto() != null ? d.getCodigoProducto() : "-", false, false));
				PdfPCell cant = celdaValor(fmt2(d.getCantidad()), false, true);
				cant.setHorizontalAlignment(Element.ALIGN_CENTER);
				tabla.addCell(cant);
				String nombreProducto = d.getDescripcion();
				if (nombreProducto == null || nombreProducto.isBlank()) {
					if (d.getProductoId() != null) {
						Repuesto rep = repuestoRepository.findById(d.getProductoId()).orElse(null);
						if (rep != null) {
							nombreProducto = rep.getDescripcion();
							if (nombreProducto == null || nombreProducto.isBlank()) {
								nombreProducto = rep.getNombre();
							}
						}
					}
				}
				if ((nombreProducto == null || nombreProducto.isBlank()) && d.getCodigoProducto() != null && !d.getCodigoProducto().isBlank()) {
					Repuesto rep = repuestoRepository.findAll().stream()
							.filter(r -> d.getCodigoProducto().equalsIgnoreCase(r.getCodigo()))
							.findFirst().orElse(null);
					if (rep != null) {
						nombreProducto = rep.getDescripcion();
						if (nombreProducto == null || nombreProducto.isBlank()) {
							nombreProducto = rep.getNombre();
						}
					}
				}
				if (nombreProducto == null || nombreProducto.isBlank()) {
					nombreProducto = "-";
				}
				PdfPCell desc = new PdfPCell();
				desc.setBorderWidth(0.5f);
				desc.setBorderColor(BORDE);
				desc.setPadding(3);
				desc.setVerticalAlignment(Element.ALIGN_TOP);
				desc.addElement(new Paragraph(nombreProducto, fnt(false, false, 8.5f, Color.BLACK)));
				String series = d.getSeriesImeisVendidos();
				desc.addElement(new Paragraph("S/N - IMEI: " + (series != null && !series.isBlank() ? series : "-"), fnt(false, false, 7.5f, GRIS)));
				tabla.addCell(desc);
				PdfPCell pu = celdaValor(fmt(d.getPrecioUnitarioSinIva()), false, true);
				pu.setHorizontalAlignment(Element.ALIGN_RIGHT);
				tabla.addCell(pu);
				PdfPCell dto = celdaValor(fmt(d.getDescuentoUsd()), false, true);
				dto.setHorizontalAlignment(Element.ALIGN_RIGHT);
				tabla.addCell(dto);
				PdfPCell pt = celdaValor(fmt(d.getSubtotalSinIva()), false, true);
				pt.setHorizontalAlignment(Element.ALIGN_RIGHT);
				tabla.addCell(pt);
			}
			doc.add(tabla);
			doc.add(espacio());

			boolean credito = "CREDITO".equals(f.getCondicionPago());
			BigDecimal totalMostrar = (credito && f.getTotalConInteres() != null) ? f.getTotalConInteres() : f.getTotalFactura();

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
			infoAd.addCell(celdaSinBorde(direccionCliente(f), false, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde("Teléfono:", true, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde(telefonoCliente(f), false, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde("Email:", true, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde(emailCliente(f), false, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde("Garantía:", true, 8, PdfEstilosHelper.DARK));
			infoAd.addCell(celdaSinBorde("30 días calendario en repuestos y mano de obra detallada.", false, 8, PdfEstilosHelper.DARK));
colIzqInf.addElement(infoAd);

			PdfPTable fp = new PdfPTable(3);
			fp.setWidthPercentage(100);
			fp.setWidths(new float[]{2.6f, 1, 1});
			fp.setSpacingBefore(4);
			fp.addCell(encabezado("Forma Pago", 1));
			fp.addCell(encabezado("Valor", 1));
			fp.addCell(encabezado("Plazo (días)", 1));
			fp.addCell(celdaSinBorde(formaPagoSriTexto(f.getFormaPagoSri()), false, 8, PdfEstilosHelper.DARK));
			PdfPCell vfp = celdaValor(fmt(totalMostrar), false, true);
			vfp.setHorizontalAlignment(Element.ALIGN_RIGHT);
			fp.addCell(vfp);
			PdfPCell plazo = celdaValor(credito && f.getDiasCredito() != null ? f.getDiasCredito().toString() : "0", false, true);
			plazo.setHorizontalAlignment(Element.ALIGN_CENTER);
			fp.addCell(plazo);
			colIzqInf.addElement(fp);

			if (credito) {
				PdfPTable fin = new PdfPTable(2);
				fin.setWidthPercentage(100);
				fin.setSpacingBefore(6);
				fin.addCell(encabezado("Resumen Financiero", 2));
				addFilaResumen(fin, "Total Pagado", fmt(nz(f.getMontoPagado())));
				addFilaResumen(fin, "Saldo a Financiar", fmt(nz(f.getTotalConInteres()).subtract(nz(f.getMontoPagado()))));
				addFilaResumen(fin, "Interés Total", fmt(nz(f.getValorInteresTotal())));
				addFilaResumen(fin, "Número de Cuotas", String.valueOf(f.getNumeroCuotas() != null ? f.getNumeroCuotas() : 0));
				addFilaResumen(fin, "Cuota Mensual", fmt(nz(f.getValorCuotaMensual())));
				addFilaResumen(fin, "Total con Intereses", fmt(nz(f.getTotalConInteres())));
				colIzqInf.addElement(fin);
			}
			bottom.addCell(colIzqInf);

			PdfPCell colDerInf = new PdfPCell();
			colDerInf.setBorder(0);
			colDerInf.setPadding(0);

			PdfPTable tot = new PdfPTable(2);
			tot.setWidthPercentage(100);
			tot.setWidths(new float[]{2, 1});
			addFilaTotal(tot, "SUBTOTAL IVA 15%", fmt(nz(f.getSubtotal15())));
			addFilaTotal(tot, "SUBTOTAL IVA 0%", fmt(nz(f.getSubtotal0())));
			addFilaTotal(tot, "EXENTO", "0.00");
			addFilaTotal(tot, "SUBTOTAL SIN IMPUESTOS", fmt(nz(f.getSubtotal15()).add(nz(f.getSubtotal0()))));
			addFilaTotal(tot, "TOTAL DESCUENTO", fmt(nz(f.getTotalDescuento())));
			addFilaTotal(tot, "ICE", "0.00");
			addFilaTotal(tot, "IVA 15%", fmt(nz(f.getValorIva15())));
			addFilaTotal(tot, "PROPINA", "0.00");
			addFilaTotal(tot, "TOTAL CONTADO", fmt(nz(f.getTotalFactura())));
			PdfPCell totLabel = new PdfPCell(new Paragraph("TOTAL", fnt(true, false, 10, PdfEstilosHelper.DARK)));
			totLabel.setBorderWidth(0.5f);
			totLabel.setBorderColor(BORDE);
			totLabel.setPadding(3);
			totLabel.setBackgroundColor(CLARO);
			tot.addCell(totLabel);
			PdfPCell totVal = new PdfPCell(new Paragraph(fmt(totalMostrar), fnt(true, false, 10, PdfEstilosHelper.DARK)));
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
			return baos.toByteArray();
} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de factura: " + e.getMessage(), e);
		}
	}

	private static class PiePagina extends PdfPageEventHelper {
		private final BaseFont font;

		PiePagina(BaseFont font) {
			this.font = font;
		}

		@Override
		public void onEndPage(PdfWriter writer, Document document) {
			PdfContentByte cb = writer.getDirectContent();
			Font f;
			if (font != null) {
				f = new Font(font, 6.5f, Font.NORMAL, GRIS);
			} else {
				f = new Font(Font.HELVETICA, 6.5f, Font.NORMAL, GRIS);
			}
			ColumnText.showTextAligned(cb, Element.ALIGN_CENTER,
					new Phrase("Comprobante generado por Sistema de Gestión y Facturación Técnica - Conserve este documento para efectos de garantía.", f),
					PageSize.A4.getWidth() / 2f, 12f, 0);
		}
	}

private static BaseFont cargarFuente(String ruta) {
		try (InputStream is = FacturaPdfService.class.getResourceAsStream(ruta)) {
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

	private String claveParaBarcode(Factura f) {
		String clave = f.getClaveAccesoSri();
		if (clave == null || clave.isBlank()) clave = generarClaveTemporal(f);
		clave = clave.replaceAll("\\s+", "");
		if (clave.length() == 49) return clave;
		if (clave.length() > 49) return clave.substring(clave.length() - 49);
		StringBuilder sb = new StringBuilder(clave);
		while (sb.length() < 49) sb.insert(0, "0");
		return sb.toString();
	}

	private String generarClaveTemporal(Factura f) {
		String fecha = (f.getFechaEmision() != null ? f.getFechaEmision() : LocalDateTime.now()).format(DateTimeFormatter.ofPattern("ddMMyyyy"));
		String rucPadded = (ruc == null ? "" : ruc).replaceAll("\\D", "");
		while (rucPadded.length() < 13) rucPadded = "0" + rucPadded;
		if (rucPadded.length() > 13) rucPadded = rucPadded.substring(0, 13);
		String ambienteDigit = ambiente != null && ambiente.toUpperCase().contains("PRUEBA") ? "2" : "1";
		String serie = "001001";
		String sec = f.getSecuencial() != null ? f.getSecuencial() : "000000001";
		while (sec.length() < 9) sec = "0" + sec;
		if (sec.length() > 9) sec = sec.substring(0, 9);
		String codigoNumerico = "12345678";
		String tipoEmision = "1";
		String dv = "0";
		String clave = fecha + "01" + rucPadded + ambienteDigit + serie + sec + codigoNumerico + tipoEmision + dv;
		if (clave.length() > 49) clave = clave.substring(0, 49);
		while (clave.length() < 49) clave = clave + "0";
		return clave;
	}

	private Image cargarLogo(int ancho, int alto) {
		String[] rutas = new String[]{"classpath:static/logo.png", (logoRuta != null && !logoRuta.isBlank()) ? "classpath:" + logoRuta : null, "classpath:logo.png"};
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

	private static BigDecimal nz(BigDecimal v) {
		return v != null ? v : BigDecimal.ZERO;
	}

	private static String fmt(BigDecimal v) {
		return (v != null ? v : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).toPlainString();
	}

	private static String fmt2(Object v) {
		if (v == null) return "0.00";
		try {
			return new BigDecimal(String.valueOf(v)).setScale(2, RoundingMode.HALF_UP).toPlainString();
		} catch (Exception e) {
			return String.valueOf(v);
		}
	}

	private static String nombreCliente(Factura f) {
		return f.getCliente() != null && f.getCliente().getNombre() != null ? f.getCliente().getNombre() : "-";
	}

	private String direccionCliente(Factura f) {
		return f.getCliente() != null && f.getCliente().getDireccion() != null && !f.getCliente().getDireccion().isBlank()
				? f.getCliente().getDireccion()
				: direccionEstablecimiento;
	}

	private String telefonoCliente(Factura f) {
		return f.getCliente() != null && f.getCliente().getTelefono() != null && !f.getCliente().getTelefono().isBlank()
				? f.getCliente().getTelefono()
				: telefono;
	}

	private String emailCliente(Factura f) {
		return f.getCliente() != null && f.getCliente().getEmail() != null && !f.getCliente().getEmail().isBlank()
				? f.getCliente().getEmail()
				: correo;
	}

	private String fechaEmision(Factura f) {
		return f.getFechaEmision() != null ? f.getFechaEmision().format(FMT) : "-";
	}

	private String ordenRef(Factura f) {
		if (f.getOrdenServicioId() != null) return "Nº " + f.getOrdenServicioId();
		if (f.getProformaId() != null) return "Nº " + f.getProformaId();
		return "-";
	}

	private static String tipoIdentificacion(Cliente c) {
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

	private static String formaPagoSriTexto(String code) {
		if (code == null) return "20 - OTROS CON UTILIZACION DEL SISTEMA FINANCIERO";
		return switch (code) {
			case "01" -> "01 - SIN UTILIZACION DEL SISTEMA FINANCIERO";
			case "02" -> "02 - TARJETA DE CREDITO";
			case "03" -> "03 - TARJETA DE DEBITO";
			case "04" -> "04 - COMPROBANTE NOTARIAL";
			case "05" -> "05 - TRANSFERENCIA / REMESA";
			case "06" -> "06 - OTROS CON COMPROBANTE BANCARIO";
			case "16" -> "16 - TARJETA DE DEBITO";
			case "19" -> "19 - TARJETA DE CREDITO";
			case "20" -> "20 - OTROS CON UTILIZACION DEL SISTEMA FINANCIERO";
			default -> code + " - OTROS";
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

	private void addFilaResumen(PdfPTable tabla, String label, String valor) {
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
