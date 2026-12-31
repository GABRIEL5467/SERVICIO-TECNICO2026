package com.taller.serviciotecnico.service;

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
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.pdf.PdfEstilosHelper;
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
public class PdfService {

	private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
	private static final NumberFormat CURRENCY = NumberFormat.getCurrencyInstance(new Locale("es", "CO"));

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

	private static final String COMPANY_NAME = "Soporte COMSOFT";
	private static final String COMPANY_TAGLINE = "Mantenimiento y Reparacion de Equipos Electronicos";
	private static final String COMPANY_ADDRESS = "Amaguña - Quito, Ecuador";
	private static final String COMPANY_PHONE = "+593 984463249";
	private static final String COMPANY_EMAIL = "soportecomsoft@gmail.com";
	private static final String COMPANY_NIT = "900.123.456-1";

	private final ResourceLoader resourceLoader;

	public PdfService(ResourceLoader resourceLoader) {
		this.resourceLoader = resourceLoader;
	}

	public byte[] generarComprobanteRecepcion(OrdenServicio orden) {
		String clave = claveParaDocumento("ORD", orden.getId());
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
				Paragraph monograma = new Paragraph(iniciales(COMPANY_NAME), fnt(true, false, 24, PdfEstilosHelper.PRIMARY));
				monograma.setAlignment(Element.ALIGN_CENTER);
				logoCell.addElement(monograma);
				Paragraph nom = new Paragraph(COMPANY_NAME, fnt(true, false, 8, PdfEstilosHelper.DARK));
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
			dt.addElement(new Paragraph(COMPANY_NAME, fnt(true, false, 10, PdfEstilosHelper.DARK)));
			dt.addElement(linea("R.U.C.: " + COMPANY_NIT, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("Direccion: " + COMPANY_ADDRESS, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("Tel: " + COMPANY_PHONE + " | " + COMPANY_EMAIL, 8, PdfEstilosHelper.DARK, false));
			datosTaller.addCell(dt);
			colIzq.addElement(datosTaller);
			top.addCell(colIzq);

			PdfPCell colDer = new PdfPCell();
			colDer.setBorderWidth(0.5f);
			colDer.setBorderColor(BORDE);
			colDer.setPadding(6);

			Paragraph tipoDoc = new Paragraph("COMPROBANTE DE RECEPCION", fnt(true, false, 14, PdfEstilosHelper.DARK));
			tipoDoc.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(tipoDoc);

			Paragraph num = new Paragraph("No. ORD-" + orden.getId(), fnt(true, false, 11, AZUL));
			num.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(num);

			colDer.addElement(lineaCentrada("NÚMERO DE ACCESO", 7.5f));
			Paragraph autNum = new Paragraph(clave, fnt(false, false, 7.5f, PdfEstilosHelper.DARK));
			autNum.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(autNum);

			PdfPTable amb = new PdfPTable(4);
			amb.setWidthPercentage(100);
			amb.setWidths(new float[]{1, 1, 1, 1});
			amb.addCell(celdaSinBorde("AMBIENTE:", true, 7.5f, PdfEstilosHelper.DARK));
			amb.addCell(celdaSinBorde("PRODUCCION", false, 7.5f, PdfEstilosHelper.DARK));
			amb.addCell(celdaSinBorde("EMISION:", true, 7.5f, PdfEstilosHelper.DARK));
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
				colDer.addElement(barcodeImg);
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
			cc.addElement(new Paragraph("Cliente: " + (orden.getCliente() != null ? orden.getCliente() : "-"), fnt(false, false, 9, PdfEstilosHelper.DARK)));
			PdfPTable fila2 = new PdfPTable(3);
			fila2.setWidthPercentage(100);
			fila2.setWidths(new float[]{2.2f, 1.4f, 1.4f});
			fila2.addCell(celdaSinBorde("Identificacion: " + (orden.getClienteCedula() != null ? orden.getClienteCedula() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila2.addCell(celdaSinBorde("Fecha: " + (orden.getFechaCreacion() != null ? orden.getFechaCreacion().toString() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila2.addCell(celdaSinBorde("Estado: " + (orden.getEstado() != null ? orden.getEstado().name() : "-"), false, 8, PdfEstilosHelper.DARK));
			cc.addElement(fila2);
			cliente.addCell(cc);
			doc.add(cliente);
			doc.add(espacio());

			PdfPTable equipo = new PdfPTable(1);
			equipo.setWidthPercentage(100);
			equipo.setSpacingBefore(4);
			PdfPCell ec = new PdfPCell();
			ec.setBorderWidth(0.5f);
			ec.setBorderColor(BORDE);
			ec.setPadding(5);
			ec.addElement(new Paragraph("Datos del Equipo", fnt(true, false, 9, PdfEstilosHelper.DARK)));
			PdfPTable fila3 = new PdfPTable(2);
			fila3.setWidthPercentage(100);
			fila3.setWidths(new float[]{1.4f, 1.4f});
			fila3.addCell(celdaSinBorde("Tipo: " + (orden.getEquipoTipo() != null ? orden.getEquipoTipo() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila3.addCell(celdaSinBorde("Marca: " + (orden.getEquipoMarca() != null ? orden.getEquipoMarca() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila3.addCell(celdaSinBorde("Modelo: " + (orden.getEquipoModelo() != null ? orden.getEquipoModelo() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila3.addCell(celdaSinBorde("Serie: " + (orden.getEquipoNumeroSerie() != null ? orden.getEquipoNumeroSerie() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila3.addCell(celdaSinBorde("Accesorios: " + (orden.getEquipoAccesorios() != null ? orden.getEquipoAccesorios() : "-"), false, 8, PdfEstilosHelper.DARK));
			fila3.addCell(celdaSinBorde("Estado Fisico: " + (orden.getEquipoEstadoFisico() != null ? orden.getEquipoEstadoFisico() : "-"), false, 8, PdfEstilosHelper.DARK));
			ec.addElement(fila3);
			equipo.addCell(ec);
			doc.add(equipo);
			doc.add(espacio());

			if (orden.getDescripcion() != null && !orden.getDescripcion().isBlank()) {
				PdfPTable descTable = new PdfPTable(1);
				descTable.setWidthPercentage(100);
				descTable.setSpacingBefore(4);
				PdfPCell dc = new PdfPCell();
				dc.setBorderWidth(0.5f);
				dc.setBorderColor(BORDE);
				dc.setPadding(5);
				dc.addElement(new Paragraph("Descripcion del Servicio", fnt(true, false, 9, PdfEstilosHelper.DARK)));
				dc.addElement(new Paragraph(orden.getDescripcion(), fnt(false, false, 8.5f, Color.BLACK)));
				descTable.addCell(dc);
				doc.add(descTable);
				doc.add(espacio());
			}

			PdfPTable tabla = new PdfPTable(5);
			tabla.setWidthPercentage(100);
			tabla.setWidths(new float[]{40f, 8f, 14f, 14f, 24f});
			tabla.setSpacingBefore(4);

			String[] cols = {"Descripcion", "Cant.", "Precio Unitario", "Subtotal", "Observaciones"};
			for (String col : cols) {
				PdfPCell hc = new PdfPCell(new Paragraph(col, fnt(true, false, 8, Color.WHITE)));
				hc.setBackgroundColor(HEADER);
				hc.setPadding(3);
				hc.setBorderWidth(0.5f);
				hc.setBorderColor(BORDE);
				hc.setHorizontalAlignment(Element.ALIGN_CENTER);
				tabla.addCell(hc);
			}
			boolean hasItems = orden.getOrdenRepuestos() != null && !orden.getOrdenRepuestos().isEmpty();
			Double totalItems = 0.0;
			if (hasItems) {
				for (OrdenRepuesto or : orden.getOrdenRepuestos()) {
					totalItems += or.getSubtotal();
					tabla.addCell(celdaValor(or.getRepuesto() != null ? or.getRepuesto().getNombre() : "Repuesto", false, false));
					tabla.addCell(celdaValor(String.valueOf(or.getCantidad()), false, true));
					tabla.addCell(celdaValor(fmt(new BigDecimal(or.getPrecioUnitario())), false, true));
					tabla.addCell(celdaValor(fmt(new BigDecimal(or.getSubtotal())), false, true));
					tabla.addCell(celdaValor("-", false, false));
				}
				PdfPCell totalLabel = new PdfPCell(new Paragraph("TOTAL REPUESTOS:", fnt(true, false, 8, NEGRO)));
				totalLabel.setColspan(3);
				totalLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalLabel.setBackgroundColor(CLARO);
				totalLabel.setBorderWidth(0.5f);
				totalLabel.setBorderColor(BORDE);
				totalLabel.setPadding(3);
				tabla.addCell(totalLabel);
				PdfPCell totalValue = new PdfPCell(new Paragraph(fmt(new BigDecimal(totalItems)), fnt(true, false, 8, NEGRO)));
				totalValue.setColspan(2);
				totalValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalValue.setBackgroundColor(CLARO);
				totalValue.setBorderWidth(0.5f);
				totalValue.setBorderColor(BORDE);
				totalValue.setPadding(3);
				tabla.addCell(totalValue);
			} else {
				PdfPCell empty = new PdfPCell(new Paragraph("No hay repuestos asignados a esta orden", fnt(false, false, 8, GRIS)));
				empty.setColspan(5);
				empty.setHorizontalAlignment(Element.ALIGN_CENTER);
				empty.setPadding(10);
				tabla.addCell(empty);
			}
			doc.add(tabla);
			doc.add(espacio());

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de recepcion: " + e.getMessage(), e);
		}
	}

	public byte[] generarProforma(Proforma proforma) {
		String clave = claveParaDocumento("PRO", proforma.getId() != null ? proforma.getId() : 0L);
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
				Paragraph monograma = new Paragraph(iniciales(COMPANY_NAME), fnt(true, false, 24, PdfEstilosHelper.PRIMARY));
				monograma.setAlignment(Element.ALIGN_CENTER);
				logoCell.addElement(monograma);
				Paragraph nom = new Paragraph(COMPANY_NAME, fnt(true, false, 8, PdfEstilosHelper.DARK));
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
			dt.addElement(new Paragraph(COMPANY_NAME, fnt(true, false, 10, PdfEstilosHelper.DARK)));
			dt.addElement(linea("R.U.C.: " + COMPANY_NIT, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("Direccion: " + COMPANY_ADDRESS, 8, PdfEstilosHelper.DARK, false));
			dt.addElement(linea("Tel: " + COMPANY_PHONE + " | " + COMPANY_EMAIL, 8, PdfEstilosHelper.DARK, false));
			datosTaller.addCell(dt);
			colIzq.addElement(datosTaller);
			top.addCell(colIzq);

			PdfPCell colDer = new PdfPCell();
			colDer.setBorderWidth(0.5f);
			colDer.setBorderColor(BORDE);
			colDer.setPadding(6);

			Paragraph tipoDoc = new Paragraph("PROFORMA / COTIZACION", fnt(true, false, 14, PdfEstilosHelper.DARK));
			tipoDoc.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(tipoDoc);

			Paragraph num = new Paragraph("No. " + (proforma.getNumero() != null ? proforma.getNumero() : "-"), fnt(true, false, 11, AZUL));
			num.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(num);

			colDer.addElement(lineaCentrada("NÚMERO DE ACCESO", 7.5f));
			Paragraph autNum = new Paragraph(clave, fnt(false, false, 7.5f, PdfEstilosHelper.DARK));
			autNum.setAlignment(Element.ALIGN_CENTER);
			colDer.addElement(autNum);

			PdfPTable amb = new PdfPTable(4);
			amb.setWidthPercentage(100);
			amb.setWidths(new float[]{1, 1, 1, 1});
			amb.addCell(celdaSinBorde("AMBIENTE:", true, 7.5f, PdfEstilosHelper.DARK));
			amb.addCell(celdaSinBorde("PRODUCCION", false, 7.5f, PdfEstilosHelper.DARK));
			amb.addCell(celdaSinBorde("EMISION:", true, 7.5f, PdfEstilosHelper.DARK));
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
				colDer.addElement(barcodeImg);
			} catch (Exception e) {
				Paragraph fallback = new Paragraph(clave, fnt(false, false, 6.5f, PdfEstilosHelper.DARK));
				fallback.setAlignment(Element.ALIGN_CENTER);
				colDer.addElement(fallback);
			}
			top.addCell(colDer);

			doc.add(top);

			PdfPTable infoTable = new PdfPTable(2);
			infoTable.setWidthPercentage(100);
			infoTable.setWidths(new float[]{1, 1});
			infoTable.setSpacingBefore(4);
			infoTable.addCell(celdaSinBorde("Orden de Servicio:", true, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde(proforma.getOrden() != null ? "#" + proforma.getOrden().getId() : "N/A", false, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde("Cliente:", true, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde(proforma.getOrden() != null ? proforma.getOrden().getCliente() : "N/A", false, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde("Fecha de Emision:", true, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde(proforma.getFechaEmision() != null ? proforma.getFechaEmision().toString() : "-", false, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde("Validez:", true, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde(proforma.getValidezDias() != null ? proforma.getValidezDias() + " dias" : "30 dias", false, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde("Estado:", true, 8, PdfEstilosHelper.DARK));
			infoTable.addCell(celdaSinBorde(proforma.getEstado() != null ? proforma.getEstado().name() : "BORRADOR", false, 8, PdfEstilosHelper.DARK));
			doc.add(infoTable);
			doc.add(espacio());

			PdfPTable tabla = new PdfPTable(5);
			tabla.setWidthPercentage(100);
			tabla.setWidths(new float[]{40f, 12f, 14f, 14f, 20f});
			tabla.setSpacingBefore(4);

			String[] cols = {"Descripcion", "Tipo", "Cant.", "Precio Unitario", "Subtotal"};
			for (String col : cols) {
				PdfPCell hc = new PdfPCell(new Paragraph(col, fnt(true, false, 8, Color.WHITE)));
				hc.setBackgroundColor(HEADER);
				hc.setPadding(3);
				hc.setBorderWidth(0.5f);
				hc.setBorderColor(BORDE);
				hc.setHorizontalAlignment(Element.ALIGN_CENTER);
				tabla.addCell(hc);
			}
			boolean hasDetails = proforma.getDetalles() != null && !proforma.getDetalles().isEmpty();
			if (hasDetails) {
				for (ProformaDetalle d : proforma.getDetalles()) {
					String tipoLabel = d.getTipo() != null
						? (d.getTipo().name().equals("MANO_DE_OBRA") ? "Mano de Obra" : "Repuesto")
						: "-";
					tabla.addCell(celdaValor(d.getDescripcion(), false, false));
					tabla.addCell(celdaValor(tipoLabel, false, true));
					tabla.addCell(celdaValor(String.valueOf(d.getCantidad()), false, true));
					tabla.addCell(celdaValor(fmt(new BigDecimal(d.getPrecioUnitario())), false, true));
					tabla.addCell(celdaValor(fmt(new BigDecimal(d.getSubtotal())), false, true));
				}
				PdfPCell totalLabel = new PdfPCell(new Paragraph("TOTAL COTIZACION:", fnt(true, false, 8, NEGRO)));
				totalLabel.setColspan(4);
				totalLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalLabel.setBackgroundColor(CLARO);
				totalLabel.setBorderWidth(0.5f);
				totalLabel.setBorderColor(BORDE);
				totalLabel.setPadding(3);
				tabla.addCell(totalLabel);
				PdfPCell totalValue = new PdfPCell(new Paragraph(fmt(new BigDecimal(proforma.getTotal() != null ? proforma.getTotal() : 0.0)), fnt(true, false, 8, NEGRO)));
				totalValue.setColspan(1);
				totalValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalValue.setBackgroundColor(CLARO);
				totalValue.setBorderWidth(0.5f);
				totalValue.setBorderColor(BORDE);
				totalValue.setPadding(3);
				tabla.addCell(totalValue);
			} else {
				PdfPCell empty = new PdfPCell(new Paragraph("No hay detalles en esta proforma", fnt(false, false, 8, GRIS)));
				empty.setColspan(5);
				empty.setHorizontalAlignment(Element.ALIGN_CENTER);
				empty.setPadding(10);
				tabla.addCell(empty);
			}
			doc.add(tabla);
			doc.add(espacio());

			if (proforma.getObservaciones() != null && !proforma.getObservaciones().isEmpty()) {
				PdfPTable obsTable = new PdfPTable(1);
				obsTable.setWidthPercentage(100);
				obsTable.setSpacingBefore(4);
				PdfPCell oc = new PdfPCell();
				oc.setBorderWidth(0.5f);
				oc.setBorderColor(BORDE);
				oc.setPadding(5);
				oc.addElement(new Paragraph("Observaciones", fnt(true, false, 9, PdfEstilosHelper.DARK)));
				oc.addElement(new Paragraph(proforma.getObservaciones(), fnt(false, false, 8.5f, Color.BLACK)));
				obsTable.addCell(oc);
				doc.add(obsTable);
				doc.add(espacio());
			}

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de proforma: " + e.getMessage(), e);
		}
	}

	private String claveParaDocumento(String prefijo, Long id) {
		String fecha = LocalDateTime.now().format(DateTimeFormatter.ofPattern("ddMMyyyy"));
		String sec = (id != null ? id : 0L) + "";
		while (sec.length() < 9) sec = "0" + sec;
		if (sec.length() > 9) sec = sec.substring(0, 9);
		String clave = fecha + "01" + COMPANY_NIT.replaceAll("\\D", "") + "1" + "001001" + sec + "12345678" + "1" + "0";
		if (clave.length() > 49) clave = clave.substring(0, 49);
		while (clave.length() < 49) clave = clave + "0";
		return clave;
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
					new Phrase("Comprobante generado por Sistema de Gestion y Facturacion Tecnica - Conserve este documento para efectos de garantia.", f),
					PageSize.A4.getWidth() / 2f, 12f, 0);
		}
	}

	private static BaseFont cargarFuente(String ruta) {
		try (InputStream is = PdfService.class.getResourceAsStream(ruta)) {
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

	private Image cargarLogo(int ancho, int alto) {
		String[] rutas = new String[]{"classpath:static/logo.png", (COMPANY_NAME != null && !COMPANY_NAME.isBlank()) ? "classpath:logo.png" : null, "classpath:logo.png"};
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

	private static String fmt(BigDecimal v) {
		return (v != null ? v : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP).toPlainString();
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
		Paragraph p = new Paragraph(texto, fnt(true, false, size, PdfEstilosHelper.DARK));
		p.setAlignment(Element.ALIGN_CENTER);
		p.setSpacingBefore(4);
		p.setSpacingAfter(1);
		return p;
	}
}
