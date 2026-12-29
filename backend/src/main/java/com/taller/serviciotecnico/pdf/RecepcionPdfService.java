package com.taller.serviciotecnico.pdf;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.awt.Color;

@Service
public class RecepcionPdfService {

	private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
	private static final NumberFormat CURRENCY = NumberFormat.getCurrencyInstance(new Locale("es", "CO"));
	private final OrdenServicioRepository repo;
	private final ResourceLoader resourceLoader;
	@Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
	@Value("${taller.ruc:0000000000000}") private String ruc;
	@Value("${taller.direccion:Amagua\u00f1a - Quito, Ecuador}") private String direccion;
	@Value("${taller.whatsapp:593000000000}") private String whatsapp;
	@Value("${app.frontend.url:http://localhost:3001}") private String frontendUrl;
	@Value("${taller.logo:}") private String logoRuta;

	public RecepcionPdfService(OrdenServicioRepository repo, ResourceLoader resourceLoader) { this.repo = repo; this.resourceLoader = resourceLoader; }

	@Transactional(readOnly = true)
	public byte[] generar(Long ordenId) {
		OrdenServicio o = repo.findById(ordenId).orElseThrow(() -> new IllegalArgumentException("Orden no encontrada"));
		try {
			Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			PdfWriter.getInstance(doc, baos);
			doc.open();

			// ===== Encabezado corporativo con colores coordinados =====
			PdfPTable header = new PdfPTable(2);
			header.setWidthPercentage(100);
			header.setWidths(new float[]{3, 1.5f});

			// Columna izquierda: logo + lema + contacto
			PdfPCell cHead = new PdfPCell();
			cHead.setBorder(0);
			cHead.setPadding(12);
			cHead.setHorizontalAlignment(Element.ALIGN_LEFT);

			Image logo = cargarLogo(140, 140);
			if (logo != null) cHead.addElement(logo);
			else {
				Paragraph logoTxt = new Paragraph("TC", PdfEstilosHelper.title());
				logoTxt.getFont().setSize(32);
				logoTxt.getFont().setColor(PdfEstilosHelper.PRIMARY);
				cHead.addElement(logoTxt);
			}
			cHead.addElement(Chunk.NEWLINE);

			Paragraph lema = new Paragraph("Mantenimiento y Reparacion de Equipos Electronicos", PdfEstilosHelper.title());
			lema.getFont().setSize(11);
			lema.getFont().setStyle(Font.BOLD);
			lema.getFont().setColor(PdfEstilosHelper.PRIMARY);
			lema.setAlignment(Element.ALIGN_LEFT);
			cHead.addElement(lema);
			cHead.addElement(Chunk.NEWLINE);

			Paragraph dir = new Paragraph("Dirección: " + direccion, PdfEstilosHelper.title());
			dir.getFont().setSize(8);
			dir.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			dir.setAlignment(Element.ALIGN_LEFT);
			cHead.addElement(dir);

			Paragraph tel = new Paragraph("Tel: +593 984463249", PdfEstilosHelper.title());
			tel.getFont().setSize(8);
			tel.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			tel.setAlignment(Element.ALIGN_LEFT);
			cHead.addElement(tel);

			Paragraph email = new Paragraph("Email: mongaeduardo546@hotmail.com | soportecomsoft@gmail.com", PdfEstilosHelper.title());
			email.getFont().setSize(8);
			email.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			email.setAlignment(Element.ALIGN_LEFT);
			cHead.addElement(email);
			header.addCell(cHead);

			// Columna derecha: ORDEN DE SERVICIO + número + fecha + estado (alineado a la derecha)
			PdfPCell cRight = new PdfPCell();
			cRight.setBorder(0);
			cRight.setPadding(12);
			cRight.setHorizontalAlignment(Element.ALIGN_RIGHT);

			Paragraph tipoDoc = new Paragraph("ORDEN DE SERVICIO", PdfEstilosHelper.title());
			tipoDoc.getFont().setSize(12);
			tipoDoc.getFont().setStyle(Font.BOLD);
			tipoDoc.getFont().setColor(PdfEstilosHelper.DARK);
			tipoDoc.setAlignment(Element.ALIGN_RIGHT);
			cRight.addElement(tipoDoc);

			Paragraph num = new Paragraph("N\u00B0 " + String.format("%06d", o.getId()), PdfEstilosHelper.title());
			num.getFont().setSize(17);
			num.getFont().setStyle(Font.BOLD);
			num.getFont().setColor(PdfEstilosHelper.PRIMARY);
			num.setAlignment(Element.ALIGN_RIGHT);
			cRight.addElement(num);
			cRight.addElement(Chunk.NEWLINE);

			Paragraph fecha = new Paragraph("Fecha: " + (o.getFechaCreacion() != null ? o.getFechaCreacion().format(FMT) : "-"), PdfEstilosHelper.title());
			fecha.getFont().setSize(7);
			fecha.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			fecha.setAlignment(Element.ALIGN_RIGHT);
			cRight.addElement(fecha);

			Paragraph estado = new Paragraph("Estado: " + (o.getEstado() != null ? o.getEstado().name() : "INGRESADO"), PdfEstilosHelper.title());
			estado.getFont().setSize(7);
			estado.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			estado.setAlignment(Element.ALIGN_RIGHT);
			cRight.addElement(estado);
			header.addCell(cRight);

			doc.add(header);

			// Línea divisoria decorativa
			PdfPTable regla = new PdfPTable(1);
			regla.setWidthPercentage(100);
			regla.addCell(PdfEstilosHelper.reglaDivisoria(PdfEstilosHelper.ACCENT, 2.5f));
			doc.add(regla);

			doc.add(Chunk.NEWLINE);

			// ===== Cliente y Equipo =====
			PdfPTable info = new PdfPTable(2);
			info.setWidthPercentage(100);
			info.setWidths(new float[]{1, 1});
			info.addCell(encabezadoCelda("DATOS DEL CLIENTE"));
			info.addCell(encabezadoCelda("DATOS DEL EQUIPO"));
			info.addCell(valorCelda(o.getCliente(), true));
			info.addCell(valorCelda((o.getEquipoTipo() != null ? o.getEquipoTipo() : "-") + " | " + (o.getEquipoMarca() != null ? o.getEquipoMarca() : "-"), true));
			info.addCell(valorCelda("C\u00e9dula/RUC: " + (o.getClienteCedula() != null ? o.getClienteCedula() : "-"), false));
			info.addCell(valorCelda("Modelo: " + (o.getEquipoModelo() != null ? o.getEquipoModelo() : "-"), false));
			info.addCell(valorCelda("Tel\u00e9fono: " + (o.getClienteTelefono() != null ? o.getClienteTelefono() : "-"), false));
			info.addCell(valorCelda("Serie/IMEI: " + (o.getEquipoNumeroSerie() != null ? o.getEquipoNumeroSerie() : "-"), false));
			info.addCell(valorCelda("Correo: " + (o.getClienteEmail() != null ? o.getClienteEmail() : "-"), false));
			info.addCell(valorCelda("Accesorios: " + (o.getEquipoAccesorios() != null ? o.getEquipoAccesorios() : "Ninguno"), false));
			doc.add(info);

			doc.add(Chunk.NEWLINE);

			// ===== Checklist estado físico =====
			PdfPTable check = new PdfPTable(1);
			check.setWidthPercentage(100);
			check.addCell(encabezadoCelda("CHECKLIST DE ESTADO FÍSICO Y SEGURIDAD (INGRESO)"));
			addChecklistItem(check, "Enciende", o.isChkEnciende());
			addChecklistItem(check, "Pantalla intacta", o.isChkPantallaIntacta());
			addChecklistItem(check, "Carcasa sin golpes", o.isChkCarcasaSinGolpes());
			addChecklistItem(check, "Tornillos completos", o.isChkTornillosCompletos());
			addChecklistItem(check, "Cliente respaldó información", o.isChkClienteRespaldo());
			Paragraph pwd = new Paragraph("Contraseña/patr\u00f3n de prueba: Registrado en sistema", PdfEstilosHelper.small());
			pwd.getFont().setSize(6.5f);
			PdfPCell pwdCell = new PdfPCell(pwd);
			pwdCell.setBorder(0);
			pwdCell.setPaddingTop(6);
			check.addCell(pwdCell);
			doc.add(check);

			doc.add(Chunk.NEWLINE);

			// ===== Falla reportada =====
			PdfPTable falla = new PdfPTable(1);
			falla.setWidthPercentage(100);
			falla.addCell(encabezadoCelda("FALLA REPORTADA Y OBSERVACIONES"));
			Paragraph ftext = new Paragraph(o.getDescripcion() != null ? o.getDescripcion() : "-", PdfEstilosHelper.normal());
			PdfPCell fcell = new PdfPCell(ftext);
			fcell.setBorderWidth(0.5f);
			fcell.setBorderColor(PdfEstilosHelper.BORDER);
			fcell.setPadding(6);
			falla.addCell(fcell);
			doc.add(falla);

			doc.add(Chunk.NEWLINE);

			// ===== Repuestos asignados =====
			addRepuestosSection(doc, o);

			// ===== Condiciones generales + QR =====
			PdfPTable legal = new PdfPTable(2);
			legal.setWidthPercentage(100);
			legal.setWidths(new float[]{3, 1});

			PdfPCell legalCol = new PdfPCell();
			legalCol.setBorder(0);
			legalCol.setPadding(4);

			addSeccion(legalCol, "CONDICIONES GENERALES DE SERVICIO TÉCNICO", PdfEstilosHelper.DARK, new String[] {
				"Responsabilidad de Datos: El taller no se responsabiliza por pérdida de información, software o configuraciones; es obligación exclusiva del cliente realizar un respaldo previo antes de entregar el equipo.",
				"Riesgos en Equipos Apagados/Mojados: Equipos que ingresan apagados, golpeados o con rastros de humedad/sulfatación pueden presentar fallas ocultas durante la revisión técnica sin responsabilidad para el taller.",
				"Costo de Revisión: Si el cliente rechaza la proforma de reparación una vez realizado el diagnóstico técnico, se cobrará un valor mínimo por concepto de revisión y desarmado.",
				"Abandono y Bodegaje: Transcurridos 30 días calendario desde la notificación de terminación o diagnóstico sin que el equipo sea retirado, se cobrará un recargo diario por bodegaje. Pasados 90 días, el taller no se responsabiliza por deterioro o custodia del bien.",
				"Retiro: Todo equipo será entregado únicamente contra presentación de este comprobante o cédula del titular registrado."
			});

			legal.addCell(legalCol);

			PdfPCell qrCol = new PdfPCell();
			qrCol.setBorder(0);
			qrCol.setPadding(4);
			qrCol.setHorizontalAlignment(Element.ALIGN_CENTER);
String numeroOrden = "ORD-" + String.format("%04d", o.getId());
			String qrTexto = frontendUrl + "/consulta-orden?orden="
					+ java.net.URLEncoder.encode(numeroOrden, java.nio.charset.StandardCharsets.UTF_8)
					+ "&id=" + java.net.URLEncoder.encode(o.getClienteCedula() == null ? "" : o.getClienteCedula(),
							java.nio.charset.StandardCharsets.UTF_8);
			Image qr = PdfEstilosHelper.generarQR(qrTexto, 90, 90);
			qrCol.addElement(qr);
			Paragraph qrLabel = new Paragraph("Escanea para consultar el estado en el portal", PdfEstilosHelper.small());
			qrLabel.getFont().setSize(6.5f);
			qrLabel.setAlignment(Element.ALIGN_CENTER);
			qrCol.addElement(qrLabel);
			legal.addCell(qrCol);
			doc.add(legal);

			doc.add(Chunk.NEWLINE);

			// ===== Firmas =====
			PdfPTable firmas = new PdfPTable(2);
			firmas.setWidthPercentage(100);
			firmas.setWidths(new float[]{1, 1});
			PdfPCell f1 = new PdfPCell();
			f1.setBorder(0);
			f1.setPaddingTop(10);
			f1.addElement(new Paragraph("_________________________", PdfEstilosHelper.small()));
			f1.addElement(new Paragraph("Firma Recepción / Taller", PdfEstilosHelper.small()));
			firmas.addCell(f1);
			PdfPCell f2 = new PdfPCell();
			f2.setBorder(0);
			f2.setPaddingTop(10);
			f2.addElement(new Paragraph("_________________________", PdfEstilosHelper.small()));
			f2.addElement(new Paragraph("Firma Cliente (Acepto condiciones)", PdfEstilosHelper.small()));
			firmas.addCell(f2);
			doc.add(firmas);

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de recepción: " + e.getMessage(), e);
		}
	}

	private void addRepuestosSection(Document doc, OrdenServicio o) throws DocumentException {
		PdfPTable title = new PdfPTable(1);
		title.setWidthPercentage(100);
		title.addCell(encabezadoCelda("REPUESTOS ASIGNADOS"));
		doc.add(title);

		PdfPTable table = new PdfPTable(5);
		table.setWidthPercentage(100);
		table.setWidths(new float[]{3, 0.8f, 1.2f, 1.3f, 1.4f});

		addRepuestoHeader(table, "Repuesto");
		addRepuestoHeader(table, "Cant.");
		addRepuestoHeader(table, "Precio Unit.");
		addRepuestoHeader(table, "Subtotal");
		addRepuestoHeader(table, "Observ.");

		List<OrdenRepuesto> repuestos = o.getOrdenRepuestos();
		if (repuestos == null || repuestos.isEmpty()) {
			PdfPCell empty = new PdfPCell(new Paragraph("No hay repuestos asignados a esta orden", PdfEstilosHelper.small()));
			empty.setColspan(5);
			empty.setHorizontalAlignment(Element.ALIGN_CENTER);
			empty.setPadding(8);
			empty.setBorderColor(PdfEstilosHelper.BORDER);
			empty.setBorderWidth(0.5f);
			table.addCell(empty);
		} else {
			double total = 0;
			for (OrdenRepuesto or : repuestos) {
				total += or.getSubtotal();
				String nombre = or.getRepuesto() != null ? or.getRepuesto().getNombre() : "Repuesto";
				addRepuestoItem(table, nombre, false);
				addRepuestoItem(table, String.valueOf(or.getCantidad()), true);
				addRepuestoItem(table, CURRENCY.format(or.getPrecioUnitario()), true);
				addRepuestoItem(table, CURRENCY.format(or.getSubtotal()), true);
				addRepuestoItem(table, "-", true);
			}

			PdfPCell totalLabel = new PdfPCell(new Phrase("TOTAL REPUESTOS:", new Font(Font.HELVETICA, 8, Font.BOLD, PdfEstilosHelper.PRIMARY)));
			totalLabel.setColspan(3);
			totalLabel.setHorizontalAlignment(Element.ALIGN_RIGHT);
			totalLabel.setBackgroundColor(new Color(219, 234, 254));
			totalLabel.setPadding(5);
			table.addCell(totalLabel);

			PdfPCell totalValue = new PdfPCell(new Phrase(CURRENCY.format(total), new Font(Font.HELVETICA, 9, Font.BOLD, PdfEstilosHelper.PRIMARY)));
			totalValue.setColspan(2);
			totalValue.setHorizontalAlignment(Element.ALIGN_RIGHT);
			totalValue.setBackgroundColor(new Color(219, 234, 254));
			totalValue.setPadding(5);
			table.addCell(totalValue);
		}
		doc.add(table);
	}

	private void addRepuestoHeader(PdfPTable table, String texto) {
		table.addCell(encabezadoCelda(texto));
	}

	private void addRepuestoItem(PdfPTable table, String texto, boolean numeric) {
		PdfPCell cell = new PdfPCell(new Paragraph(texto, PdfEstilosHelper.normal()));
		cell.setBorderWidth(0.5f);
		cell.setBorderColor(PdfEstilosHelper.BORDER);
		cell.setPadding(3);
		cell.setHorizontalAlignment(numeric ? Element.ALIGN_RIGHT : Element.ALIGN_LEFT);
		table.addCell(cell);
	}

	private void addSeccion(PdfPCell cell, String titulo, Color color, String[] clauses) {
		Paragraph title = new Paragraph(titulo, PdfEstilosHelper.bold());
		title.getFont().setSize(7.5f);
		title.getFont().setColor(color);
		title.setSpacingBefore(4);
		title.setSpacingAfter(2);
		cell.addElement(title);
		for (String cl : clauses) {
			Paragraph p = new Paragraph("• " + cl, PdfEstilosHelper.small());
			p.getFont().setSize(7f);
			p.setAlignment(Element.ALIGN_JUSTIFIED);
			p.setSpacingAfter(2);
			cell.addElement(p);
		}
	}

	private void addChecklistItem(PdfPTable table, String texto, boolean marcado) {
		Paragraph pp = new Paragraph((marcado ? "[x]" : "[ ]") + "  " + texto, PdfEstilosHelper.normal());
		PdfPCell row = new PdfPCell(pp);
		row.setBorder(0);
		row.setPaddingBottom(4);
		table.addCell(row);
	}

	private Paragraph paraBlanco(String texto, float size) {
		Paragraph p = new Paragraph(texto, PdfEstilosHelper.small());
		p.getFont().setSize(size);
		p.getFont().setColor(java.awt.Color.WHITE);
		return p;
	}

	private PdfPCell encabezadoCelda(String texto) {
		Font f = PdfEstilosHelper.bold();
		f.setColor(java.awt.Color.WHITE);
		PdfPCell c = new PdfPCell(new Paragraph(texto, f));
		c.setBackgroundColor(PdfEstilosHelper.DARK);
		c.setPadding(4);
		c.setBorder(0);
		return c;
	}

	private PdfPCell valorCelda(String texto, boolean negrita) {
		Font f = PdfEstilosHelper.normal();
		if (negrita) f.setStyle(Font.BOLD);
		PdfPCell c = new PdfPCell(new Paragraph(texto, f));
		c.setBorderWidth(0.5f);
		c.setBorderColor(PdfEstilosHelper.BORDER);
		c.setPadding(3);
		return c;
	}

	private Image cargarLogo(int ancho, int alto) {
		if (logoRuta == null || logoRuta.isBlank()) return null;
		try {
			Resource res = resourceLoader.getResource(logoRuta.startsWith("classpath:") ? logoRuta : "classpath:" + logoRuta);
			if (!res.exists()) return null;
			try (InputStream is = res.getInputStream()) {
				byte[] datos = is.readAllBytes();
				return PdfEstilosHelper.generarLogo(datos, ancho, alto);
			}
		} catch (Exception e) {
			return null;
		}
	}
}