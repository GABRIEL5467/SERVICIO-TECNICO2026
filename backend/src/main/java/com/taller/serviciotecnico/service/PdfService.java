package com.taller.serviciotecnico.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import org.springframework.stereotype.Service;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ClassPathResource;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.text.NumberFormat;
import java.util.Locale;

@Service
public class PdfService {

	private static final NumberFormat CURRENCY = NumberFormat.getCurrencyInstance(new Locale("es", "CO"));
	private static final String COMPANY_NAME = "Soporte COMSOFT";
	private static final String COMPANY_TAGLINE = "Mantenimiento y Reparacion de Equipos Electronicos";
	private static final String COMPANY_ADDRESS = "Amaguña - Quito, Ecuador";
	private static final String COMPANY_PHONE = "+593 984463249";
	private static final String COMPANY_EMAIL = "soportecomsoft@gmail.com";
	private static final String COMPANY_NIT = "900.123.456-1";

	private static final Color BRAND_COLOR = new Color(37, 99, 235);
	private static final Color BRAND_DARK = new Color(30, 58, 138);
	private static final Color BRAND_LIGHT = new Color(219, 234, 254);
	private static final Color SLATE_50 = new Color(248, 250, 252);
	private static final Color SLATE_100 = new Color(241, 245, 249);
	private static final Color SLATE_200 = new Color(226, 232, 240);
	private static final Color SLATE_500 = new Color(100, 116, 139);
	private static final Color SLATE_700 = new Color(51, 65, 85);
	private static final Color EMERALD_50 = new Color(232, 249, 244);
	private static final Color AMBER_50 = new Color(255, 251, 235);
	private static final Color ROSE_50 = new Color(255, 245, 249);

	private static final Font TITLE_FONT = new Font(Font.HELVETICA, 22, Font.BOLD, BRAND_DARK);
	private static final Font SUBTITLE_FONT = new Font(Font.HELVETICA, 10, Font.NORMAL, SLATE_500);
	private static final Font HEADER_FONT = new Font(Font.HELVETICA, 8, Font.BOLD, Color.WHITE);
	private static final Font CELL_FONT = new Font(Font.HELVETICA, 8, Font.NORMAL, SLATE_700);
	private static final Font CELL_BOLD_FONT = new Font(Font.HELVETICA, 8, Font.BOLD, BRAND_DARK);
	private static final Font LABEL_FONT = new Font(Font.HELVETICA, 7.5f, Font.BOLD, SLATE_500);
	private static final Font VALUE_FONT = new Font(Font.HELVETICA, 8, Font.NORMAL, SLATE_700);
	private static final Font SMALL_FONT = new Font(Font.HELVETICA, 6.5f, Font.NORMAL, SLATE_500);
	private static final Font TOTAL_LABEL_FONT = new Font(Font.HELVETICA, 9, Font.BOLD, SLATE_700);
	private static final Font PRICING_LABEL_FONT = new Font(Font.HELVETICA, 7, Font.BOLD, SLATE_700);
	private static final Font TOTAL_VALUE_FONT = new Font(Font.HELVETICA, 11, Font.BOLD, BRAND_DARK);
	private static final Font FOOTER_FONT = new Font(Font.HELVETICA, 7, Font.NORMAL, SLATE_500);
	private static final Font SECTION_FONT = new Font(Font.HELVETICA, 9, Font.BOLD, Color.WHITE);
	private static final Font DOC_TITLE_FONT = new Font(Font.HELVETICA, 16, Font.BOLD, BRAND_COLOR);

	private static Image brandImage;

	static {
		brandImage = loadBrandImage();
	}

	private static Image loadBrandImage() {
		// 1. Intento desde classpath (recurso embebido en el JAR)
		try {
			Resource res = new ClassPathResource("logo.png");
			if (res.exists()) {
				return Image.getInstance(res.getInputStream().readAllBytes());
			}
		} catch (Exception ignored) {
		}

		// 2. Fallbacks por ruta de archivo (para desarrollo local)
		String[] paths = {
			"frontend/public/logo.png",
			"../../frontend/public/logo.png",
			"logo.png",
			"frontend/public/logo.webp",
			"../../frontend/public/logo.webp",
			"logo.webp",
		};
		for (String path : paths) {
			try {
				File f = new File(path);
				if (f.exists() && f.isFile()) {
					return Image.getInstance(f.getAbsolutePath());
				}
			} catch (Exception ignored) {
			}
		}
		return null;
	}

	public byte[] generarComprobanteRecepcion(OrdenServicio orden) {
		try {
			Document document = new Document(PageSize.A4, 55, 55, 75, 75);
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			PdfWriter writer = PdfWriter.getInstance(document, baos);
			writer.setPageEvent(new FooterPageEvent());
			document.open();

			addBrandHeader(document);
			addDocumentTitle(document, "COMPROBANTE DE RECEPCION", "Orden de Servicio #" + orden.getId());

			addInfoBadgeRow(document, orden);

			addSectionHeader(document, "DATOS DEL CLIENTE Y DEL EQUIPO");

			// Tabla principal de 2 columnas: cliente a la izquierda, equipo a la derecha
			PdfPTable mainInfoTable = new PdfPTable(2);
			mainInfoTable.setWidthPercentage(100);
			mainInfoTable.setWidths(new float[]{1, 1});

			// Celda izquierda: Datos del Cliente
			PdfPTable clienteTable = new PdfPTable(2);
			clienteTable.setWidthPercentage(100);
			clienteTable.setWidths(new float[]{1, 1.5f});
			addInfoRow(clienteTable, "Nombre:", orden.getCliente() != null ? orden.getCliente() : "-");
			addInfoRow(clienteTable, "Cedula/RUC:", orden.getClienteCedula() != null ? orden.getClienteCedula() : "-");
			addInfoRow(clienteTable, "Telefono:", orden.getClienteTelefono() != null ? orden.getClienteTelefono() : "-");
			addInfoRow(clienteTable, "Email:", orden.getClienteEmail() != null ? orden.getClienteEmail() : "-");
			addInfoRow(clienteTable, "Direccion:", orden.getClienteDireccion() != null ? orden.getClienteDireccion() : "-");

			PdfPCell clienteCell = new PdfPCell(clienteTable);
			clienteCell.setBorder(Rectangle.NO_BORDER);
			clienteCell.setPadding(4);
			mainInfoTable.addCell(clienteCell);

			// Celda derecha: Datos del Equipo
			PdfPTable equipoTable = new PdfPTable(2);
			equipoTable.setWidthPercentage(100);
			equipoTable.setWidths(new float[]{1, 1.5f});
			addInfoRow(equipoTable, "Tipo de Equipo:", orden.getEquipoTipo() != null ? orden.getEquipoTipo() : "-");
			addInfoRow(equipoTable, "Marca:", orden.getEquipoMarca() != null ? orden.getEquipoMarca() : "-");
			addInfoRow(equipoTable, "Modelo:", orden.getEquipoModelo() != null ? orden.getEquipoModelo() : "-");
			addInfoRow(equipoTable, "Numero de Serie:", orden.getEquipoNumeroSerie() != null ? orden.getEquipoNumeroSerie() : "-");
			addInfoRow(equipoTable, "Accesorios Entregados:", orden.getEquipoAccesorios() != null ? orden.getEquipoAccesorios() : "-");
			addInfoRow(equipoTable, "Estado Fisico:", orden.getEquipoEstadoFisico() != null ? orden.getEquipoEstadoFisico() : "-");

			PdfPCell equipoCell = new PdfPCell(equipoTable);
			equipoCell.setBorder(Rectangle.NO_BORDER);
			equipoCell.setPadding(4);
			mainInfoTable.addCell(equipoCell);

			document.add(mainInfoTable);

			addSectionHeader(document, "DESCRIPCION DEL SERVICIO");
			Paragraph desc = new Paragraph(orden.getDescripcion() != null ? orden.getDescripcion() : "Sin descripcion registrada.", VALUE_FONT);
			desc.setAlignment(Element.ALIGN_JUSTIFIED);
			PdfPTable descTable = new PdfPTable(1);
			descTable.setWidthPercentage(100);
			PdfPCell descCell = new PdfPCell(desc);
			descCell.setBorderColor(SLATE_200);
			descCell.setBackgroundColor(SLATE_50);
			descCell.setPadding(8);
			descCell.setBorderWidth(1);
			descTable.addCell(descCell);
			document.add(descTable);

			addChecklistRecepcion(document, orden);

			addSectionHeader(document, "REPUESTOS ASIGNADOS");
			PdfPTable itemsTable = new PdfPTable(5);
			itemsTable.setWidthPercentage(100);
			itemsTable.setWidths(new float[]{3, 0.8f, 1.2f, 1.3f, 1.4f});
			addHeaderCell(itemsTable, "Repuesto");
			addHeaderCell(itemsTable, "Cant.");
			addHeaderCell(itemsTable, "Precio Unit.");
			addHeaderCell(itemsTable, "Subtotal");
			addHeaderCell(itemsTable, "Observ.");

			boolean hasItems = orden.getOrdenRepuestos() != null && !orden.getOrdenRepuestos().isEmpty();
			Double totalItems = 0.0;
			if (hasItems) {
				for (int i = 0; i < orden.getOrdenRepuestos().size(); i++) {
					OrdenRepuesto or = orden.getOrdenRepuestos().get(i);
					totalItems += or.getSubtotal();

					addItemCell(itemsTable, or.getRepuesto() != null ? or.getRepuesto().getNombre() : "Repuesto", false, i);
					addItemCell(itemsTable, String.valueOf(or.getCantidad()), true, i);
					addItemCell(itemsTable, CURRENCY.format(or.getPrecioUnitario()), true, i);
					addItemCell(itemsTable, CURRENCY.format(or.getSubtotal()), true, i);
					addItemCell(itemsTable, "-", true, i);
				}
				PdfPCell totalLabel = new PdfPCell(new Phrase("TOTAL REPUESTOS:", CELL_BOLD_FONT));
				totalLabel.setColspan(3);
				totalLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalLabel.setBackgroundColor(BRAND_LIGHT);
				totalLabel.setBorderColor(SLATE_200);
				totalLabel.setPadding(5);
				itemsTable.addCell(totalLabel);

				PdfPCell totalValue = new PdfPCell(new Phrase(CURRENCY.format(totalItems), TOTAL_VALUE_FONT));
				totalValue.setColspan(2);
				totalValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
				totalValue.setBackgroundColor(BRAND_LIGHT);
				totalValue.setBorderColor(SLATE_200);
				totalValue.setPadding(5);
				itemsTable.addCell(totalValue);
			} else {
				PdfPCell empty = new PdfPCell(new Phrase("No hay repuestos asignados a esta orden", SMALL_FONT));
				empty.setColspan(5);
				empty.setHorizontalAlignment(Element.ALIGN_CENTER);
				empty.setPadding(10);
				itemsTable.addCell(empty);
			}
			document.add(itemsTable);

			Paragraph spacer = new Paragraph();
			spacer.setSpacingBefore(8);
			document.add(spacer);

			addObservationsBox(document, orden.getObservaciones());

			addSignatureBlock(document, orden);

			Paragraph termsSpacer = new Paragraph();
			termsSpacer.setSpacingBefore(6);
			document.add(termsSpacer);

			addTermsFooter(document);

			document.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de recepcion: " + e.getMessage(), e);
		}
	}

	public byte[] generarProforma(Proforma proforma) {
		try {
			Document document = new Document(PageSize.A4, 55, 55, 75, 75);
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			PdfWriter writer = PdfWriter.getInstance(document, baos);
			writer.setPageEvent(new FooterPageEvent());
			document.open();

			addBrandHeader(document);
			addDocumentTitle(document, "PROFORMA / COTIZACION", "Numero: " + proforma.getNumero());

			PdfPTable infoTable = new PdfPTable(2);
			infoTable.setWidthPercentage(100);
			infoTable.setWidths(new float[]{1, 1});
			addInfoRow(infoTable, "Orden de Servicio:", proforma.getOrden() != null ? "#" + proforma.getOrden().getId() : "N/A");
			addInfoRow(infoTable, "Cliente:", proforma.getOrden() != null ? proforma.getOrden().getCliente() : "N/A");
			addInfoRow(infoTable, "Fecha de Emision:", proforma.getFechaEmision() != null ? proforma.getFechaEmision().toString() : "-");
			addInfoRow(infoTable, "Validez:", proforma.getValidezDias() != null ? proforma.getValidezDias() + " dias" : "30 dias");
			addInfoRow(infoTable, "Estado:", proforma.getEstado() != null ? proforma.getEstado().name() : "BORRADOR");
			if (proforma.getObservaciones() != null && !proforma.getObservaciones().isEmpty()) {
				addInfoRow(infoTable, "Observaciones:", proforma.getObservaciones());
			}
			document.add(infoTable);

			addSectionHeader(document, "DETALLE DE LA COTIZACION");
			PdfPTable itemsTable = new PdfPTable(5);
			itemsTable.setWidthPercentage(100);
			itemsTable.setWidths(new float[]{3, 1, 1, 1.4f, 1.4f});
			addHeaderCell(itemsTable, "Descripcion");
			addHeaderCell(itemsTable, "Tipo");
			addHeaderCell(itemsTable, "Cant.");
			addHeaderCell(itemsTable, "Precio Unit.");
			addHeaderCell(itemsTable, "Subtotal");

			boolean hasDetails = proforma.getDetalles() != null && !proforma.getDetalles().isEmpty();
			if (hasDetails) {
				for (int i = 0; i < proforma.getDetalles().size(); i++) {
					ProformaDetalle d = proforma.getDetalles().get(i);
					String tipoLabel = d.getTipo() != null
						? (d.getTipo().name().equals("MANO_DE_OBRA") ? "Mano de Obra" : "Repuesto")
						: "-";

					addItemCell(itemsTable, d.getDescripcion(), false, i);
					addItemCell(itemsTable, tipoLabel, true, i);
					addItemCell(itemsTable, String.valueOf(d.getCantidad()), true, i);
					addItemCell(itemsTable, CURRENCY.format(d.getPrecioUnitario()), true, i);
					addItemCell(itemsTable, CURRENCY.format(d.getSubtotal()), true, i);
				}
			} else {
				PdfPCell empty = new PdfPCell(new Phrase("No hay detalles en esta proforma", SMALL_FONT));
				empty.setColspan(5);
				empty.setHorizontalAlignment(Element.ALIGN_CENTER);
				empty.setPadding(10);
				itemsTable.addCell(empty);
			}
			document.add(itemsTable);

			addPricingSummary(document, proforma.getTotal(), "TOTAL DE LA COTIZACION (CON IVA)");

			addObservationsBox(document, proforma.getObservaciones());

			Paragraph termsSpacerP = new Paragraph();
			termsSpacerP.setSpacingBefore(6);
			document.add(termsSpacerP);

			addTermsFooter(document);

			document.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de proforma: " + e.getMessage(), e);
		}
	}

	private void addInfoBadgeRow(Document document, OrdenServicio orden) throws DocumentException {
		PdfPTable badgeTable = new PdfPTable(3);
		badgeTable.setWidthPercentage(100);
		badgeTable.setWidths(new float[]{1, 1, 1});

		PdfPCell estado = new PdfPCell();
		estado.setBackgroundColor(SLATE_50);
		estado.setBorderColor(SLATE_200);
		estado.setBorderWidth(1);
		estado.setPadding(4);
		estado.addElement(new Paragraph("ESTADO", LABEL_FONT));
		estado.addElement(new Paragraph(orden.getEstado() != null ? orden.getEstado().name() : "PENDIENTE", new Font(Font.HELVETICA, 9, Font.BOLD, BRAND_COLOR)));
		badgeTable.addCell(estado);

		PdfPCell fecha = new PdfPCell();
		fecha.setBackgroundColor(SLATE_50);
		fecha.setBorderColor(SLATE_200);
		fecha.setBorderWidth(1);
		fecha.setPadding(4);
		fecha.addElement(new Paragraph("FECHA RECEPCION", LABEL_FONT));
		fecha.addElement(new Paragraph(orden.getFechaCreacion() != null ? orden.getFechaCreacion().toString() : "-", VALUE_FONT));
		badgeTable.addCell(fecha);

		PdfPCell tecnico = new PdfPCell();
		tecnico.setBackgroundColor(SLATE_50);
		tecnico.setBorderColor(SLATE_200);
		tecnico.setBorderWidth(1);
		tecnico.setPadding(4);
		tecnico.addElement(new Paragraph("TECNICO ASIGNADO", LABEL_FONT));
		tecnico.addElement(new Paragraph(orden.getUsuario() != null ? orden.getUsuario().getEmail() : "Sin asignar", VALUE_FONT));
		badgeTable.addCell(tecnico);

		document.add(badgeTable);
	}

	private void addBrandHeader(Document document) throws DocumentException {
		// Header: logo a la izquierda mas grande, empresa centrado (ancho completo)
		PdfPTable header = new PdfPTable(1);
		header.setWidthPercentage(100);

		PdfPCell cell = new PdfPCell();
		cell.setBorder(Rectangle.NO_BORDER);
		cell.setPaddingBottom(4);
		cell.setHorizontalAlignment(Element.ALIGN_LEFT);
		cell.setVerticalAlignment(Element.ALIGN_TOP);

		if (brandImage != null) {
			brandImage.scaleToFit(150, 150);
			cell.addElement(brandImage);
			cell.addElement(Chunk.NEWLINE);
		}

		cell.addElement(new Paragraph(COMPANY_TAGLINE, SUBTITLE_FONT));
		cell.addElement(new Paragraph(COMPANY_ADDRESS, FOOTER_FONT));
		cell.addElement(new Paragraph("Tel: " + COMPANY_PHONE + " | " + COMPANY_EMAIL, FOOTER_FONT));
		header.addCell(cell);

		document.add(header);
		document.add(Chunk.NEWLINE);

		// Regla de acento
		PdfPTable rule = new PdfPTable(1);
		rule.setWidthPercentage(100);
		PdfPCell rc = new PdfPCell();
		rc.setBorder(Rectangle.NO_BORDER);
		rc.setBorderWidthBottom(3);
		rc.setBorderColorBottom(BRAND_COLOR);
		rc.setFixedHeight(4);
		rule.addCell(rc);
		document.add(rule);
		document.add(Chunk.NEWLINE);
	}

	private void addDocumentTitle(Document document, String title, String subtitle) throws DocumentException {
		Paragraph t = new Paragraph(title, DOC_TITLE_FONT);
		t.setAlignment(Element.ALIGN_CENTER);
		document.add(t);
		Paragraph s = new Paragraph(subtitle, new Font(Font.HELVETICA, 9, Font.BOLD, BRAND_COLOR));
		s.setAlignment(Element.ALIGN_CENTER);
		document.add(s);
		document.add(Chunk.NEWLINE);
	}

	private void addSectionHeader(Document document, String text) throws DocumentException {
		PdfPTable section = new PdfPTable(1);
		section.setWidthPercentage(100);
		PdfPCell cell = new PdfPCell(new Paragraph(text, SECTION_FONT));
		cell.setBackgroundColor(BRAND_DARK);
		cell.setPadding(2);
		cell.setBorderColor(BRAND_DARK);
		section.addCell(cell);
		document.add(section);
	}

	private void addInfoRow(PdfPTable table, String label, String value) {
		PdfPCell lc = new PdfPCell(new Phrase(label, LABEL_FONT));
		lc.setBackgroundColor(SLATE_50);
		lc.setBorderColor(SLATE_200);
		lc.setPadding(3);
		table.addCell(lc);

		PdfPCell vc = new PdfPCell(new Phrase(value, VALUE_FONT));
		vc.setBorderColor(SLATE_200);
		vc.setPadding(3);
		table.addCell(vc);
	}

	private void addHeaderCell(PdfPTable table, String text) {
		PdfPCell c = new PdfPCell(new Phrase(text, HEADER_FONT));
		c.setBackgroundColor(BRAND_DARK);
		c.setBorderColor(BRAND_DARK);
		c.setPadding(6);
		c.setHorizontalAlignment(Element.ALIGN_CENTER);
		table.addCell(c);
	}

	private void addItemCell(PdfPTable table, String text, boolean numeric, int index) {
		PdfPCell c = new PdfPCell(new Phrase(text, CELL_FONT));
		c.setBorderColor(SLATE_200);
		c.setPadding(3);
		c.setHorizontalAlignment(numeric ? Element.ALIGN_RIGHT : Element.ALIGN_LEFT);
		if (index % 2 == 1) c.setBackgroundColor(SLATE_50);
		table.addCell(c);
	}

	private void addPricingSummary(Document document, Double total, String label) throws DocumentException {
		PdfPTable summaryTable = new PdfPTable(2);
		summaryTable.setWidthPercentage(100);
		summaryTable.setWidths(new float[]{1, 1});

		PdfPCell labelCell = new PdfPCell(new Phrase(label, PRICING_LABEL_FONT));
		labelCell.setBorder(Rectangle.NO_BORDER);
		labelCell.setPadding(4);
		labelCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
		summaryTable.addCell(labelCell);

		PdfPCell valueCell = new PdfPCell(new Phrase(CURRENCY.format(total != null ? total : 0.0), TOTAL_VALUE_FONT));
		valueCell.setBorder(Rectangle.NO_BORDER);
		valueCell.setPadding(4);
		valueCell.setHorizontalAlignment(Element.ALIGN_LEFT);
		summaryTable.addCell(valueCell);

		PdfPTable box = new PdfPTable(1);
		box.setWidthPercentage(100);
		PdfPCell boxCell = new PdfPCell(summaryTable);
		boxCell.setBackgroundColor(BRAND_LIGHT);
		boxCell.setBorderColor(BRAND_COLOR);
		boxCell.setBorderWidth(1);
		boxCell.setPadding(8);
		box.addCell(boxCell);
		document.add(box);
	}

	private void addChecklistRecepcion(Document document, OrdenServicio orden) throws DocumentException {
		addSectionHeader(document, "CHECKLIST DE ESTADO FÍSICO Y SEGURIDAD (INGRESO)");
		PdfPTable table = new PdfPTable(1);
		table.setWidthPercentage(100);
		addChecklistItem(table, "Enciende", orden.isChkEnciende());
		addChecklistItem(table, "Pantalla intacta", orden.isChkPantallaIntacta());
		addChecklistItem(table, "Carcasa sin golpes", orden.isChkCarcasaSinGolpes());
		addChecklistItem(table, "Tornillos completos", orden.isChkTornillosCompletos());
		addChecklistItem(table, "Cliente respaldó información", orden.isChkClienteRespaldo());
		document.add(table);

		Paragraph pwd = new Paragraph("Contraseña/patrón de prueba: Registrado en sistema", SMALL_FONT);
		pwd.setSpacingBefore(4);
		document.add(pwd);
	}

	private void addChecklistItem(PdfPTable table, String texto, boolean marcado) {
		PdfPCell cell = new PdfPCell(new Phrase((marcado ? "[x]" : "[ ]") + "  " + texto, CELL_FONT));
		cell.setBorderColor(SLATE_200);
		cell.setPadding(3);
		table.addCell(cell);
	}

	private void addObservationsBox(Document document, String observaciones) throws DocumentException {
		if (observaciones == null || observaciones.trim().isEmpty()) return;
		addSectionHeader(document, "OBSERVACIONES");
		Paragraph obs = new Paragraph(observaciones, VALUE_FONT);
		obs.setAlignment(Element.ALIGN_JUSTIFIED);
		PdfPTable obsTable = new PdfPTable(1);
		obsTable.setWidthPercentage(100);
		PdfPCell obsCell = new PdfPCell(obs);
		obsCell.setBorderColor(SLATE_200);
		obsCell.setBackgroundColor(ROSE_50);
		obsCell.setPadding(8);
		obsCell.setBorderWidth(1);
		obsTable.addCell(obsCell);
		document.add(obsTable);
	}

	private void addSignatureBlock(Document document, OrdenServicio orden) throws DocumentException {
		addSectionHeader(document, "CONFORME Y FIRMA");

		PdfPTable sigTable = new PdfPTable(2);
		sigTable.setWidthPercentage(100);
		sigTable.setWidths(new float[]{1, 1});

		PdfPCell clienteCell = new PdfPCell();
		clienteCell.setBorder(Rectangle.NO_BORDER);
		clienteCell.setPadding(2);
		clienteCell.addElement(new Paragraph("Cliente (firma)", SMALL_FONT));
		clienteCell.addElement(Chunk.NEWLINE);
		clienteCell.addElement(new Paragraph("_______________________________", SMALL_FONT));
		clienteCell.addElement(new Paragraph(orden.getCliente() != null ? orden.getCliente() : "", SMALL_FONT));
		sigTable.addCell(clienteCell);

		PdfPCell tecnicoCell = new PdfPCell();
		tecnicoCell.setBorder(Rectangle.NO_BORDER);
		tecnicoCell.setPadding(2);
		tecnicoCell.addElement(new Paragraph("Tecnico Responsable", SMALL_FONT));
		tecnicoCell.addElement(Chunk.NEWLINE);
		tecnicoCell.addElement(new Paragraph("_______________________________", SMALL_FONT));
		tecnicoCell.addElement(new Paragraph(orden.getUsuario() != null ? orden.getUsuario().getEmail() : "", SMALL_FONT));
		sigTable.addCell(tecnicoCell);

		document.add(sigTable);
	}

	private void addTermsFooter(Document document) throws DocumentException {
		PdfPTable termsTable = new PdfPTable(1);
		termsTable.setWidthPercentage(100);
		PdfPCell termsCell = new PdfPCell();
		termsCell.setBorderColor(SLATE_200);
		termsCell.setBackgroundColor(SLATE_50);
		termsCell.setBorderWidth(1);
		termsCell.setPadding(6);

		Paragraph conditionsTitle = new Paragraph("CONDICIONES GENERALES DE SERVICIO TÉCNICO", new Font(Font.HELVETICA, 7.5f, Font.BOLD, BRAND_DARK));
		conditionsTitle.setAlignment(Element.ALIGN_JUSTIFIED);
		conditionsTitle.setSpacingBefore(2);
		conditionsTitle.setSpacingAfter(2);
		termsCell.addElement(conditionsTitle);

		String[] conditions = {
			"Responsabilidad de Datos: El taller no se responsabiliza por pérdida de información, software o configuraciones; es obligación exclusiva del cliente realizar un respaldo previo antes de entregar el equipo.",
			"Riesgos en Equipos Apagados/Mojados: Equipos que ingresan apagados, golpeados o con rastros de humedad/sulfatación pueden presentar fallas ocultas durante la revisión técnica sin responsabilidad para el taller.",
			"Costo de Revisión: Si el cliente rechaza la proforma de reparación una vez realizado el diagnóstico técnico, se cobrará un valor mínimo por concepto de revisión y desarmado.",
			"Abandono y Bodegaje: Transcurridos 30 días calendario desde la notificación de terminación o diagnóstico sin que el equipo sea retirado, se cobrará un recargo diario por bodegaje. Pasados 90 días, el taller no se responsabiliza por deterioro o custodia del bien.",
			"Retiro: Todo equipo será entregado únicamente contra presentación de este comprobante o cédula del titular registrado."
		};
		for (String cl : conditions) {
			Paragraph p = new Paragraph("• " + cl, FOOTER_FONT);
			p.setAlignment(Element.ALIGN_JUSTIFIED);
			p.setLeading(8.5f);
			p.setSpacingAfter(2);
			termsCell.addElement(p);
		}

		Paragraph thanks = new Paragraph("Gracias por confiar en " + COMPANY_NAME, FOOTER_FONT);
		thanks.setAlignment(Element.ALIGN_CENTER);
		thanks.setSpacingBefore(6);
		termsCell.addElement(thanks);

		termsTable.addCell(termsCell);
		document.add(termsTable);
	}

	private static class FooterPageEvent extends PdfPageEventHelper {
		@Override
		public void onEndPage(PdfWriter writer, Document document) {
			PdfContentByte cb = writer.getDirectContent();
			cb.saveState();
			cb.setColorStroke(SLATE_200);
			cb.setLineWidth(0.5f);
			cb.moveTo(55, 46);
			cb.lineTo(document.getPageSize().getWidth() - 55, 46);
			cb.stroke();

			cb.beginText();
			cb.setFontAndSize(FontFactory.getFont(FontFactory.HELVETICA, 6.5f).getBaseFont(), 6.5f);
			cb.setColorFill(SLATE_500);
			cb.showTextAligned(Element.ALIGN_LEFT, COMPANY_NAME + "  |  " + COMPANY_ADDRESS + "  |  " + COMPANY_PHONE + "  |  " + COMPANY_EMAIL, 55, 34, 0);
			cb.showTextAligned(Element.ALIGN_RIGHT, "Pagina " + writer.getPageNumber(), document.getPageSize().getWidth() - 55, 34, 0);
			cb.endText();
			cb.restoreState();
		}
	}
}
