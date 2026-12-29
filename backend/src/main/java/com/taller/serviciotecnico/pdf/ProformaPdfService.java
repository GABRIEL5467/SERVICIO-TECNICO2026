package com.taller.serviciotecnico.pdf;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import com.taller.serviciotecnico.model.EstadoProductoSerie;
import com.taller.serviciotecnico.model.ProductoSerie;
import com.taller.serviciotecnico.repository.ProductoSerieRepository;
import com.taller.serviciotecnico.repository.ProformaRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProformaPdfService {

	private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
	private final ProformaRepository repo;
	private final ProductoSerieRepository serieRepo;
	private final ResourceLoader resourceLoader;
	@Value("${taller.nombre:Soporte COMSOFT}") private String nombre;
	@Value("${taller.ruc:0000000000000}") private String ruc;
	@Value("${taller.direccion:Amagua\u00f1a - Quito, Ecuador}") private String direccion;
	@Value("${taller.whatsapp:593000000000}") private String whatsapp;
	@Value("${taller.correo:correo@taller.com}") private String correo;
	@Value("${taller.logo:}") private String logoRuta;

	public ProformaPdfService(ProformaRepository repo, ProductoSerieRepository serieRepo, ResourceLoader resourceLoader) { this.repo = repo; this.serieRepo = serieRepo; this.resourceLoader = resourceLoader; }

	@Transactional(readOnly = true)
	public byte[] generar(Long proformaId) {
		Proforma p = repo.findById(proformaId).orElseThrow(() -> new IllegalArgumentException("Proforma no encontrada"));
		List<ProformaDetalle> detalles = p.getDetalles() != null ? p.getDetalles() : List.of();
		try {
			Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			PdfWriter.getInstance(doc, baos);
			doc.open();

			// ===== Encabezado corporativo con colores coordinados =====
			PdfPTable header = new PdfPTable(2);
			header.setWidthPercentage(100);
			header.setWidths(new float[]{3, 1.5f});

			// Fila 1: columna izquierda (logo + lema + contacto) | columna derecha (PROFORMA TÉCNICA + datos)
			PdfPCell hHead = new PdfPCell();
			hHead.setBorder(0);
			hHead.setPadding(12);
			hHead.setHorizontalAlignment(Element.ALIGN_LEFT);

			Image logo = cargarLogo(140, 140);
			if (logo != null) hHead.addElement(logo);
			else {
				Paragraph logoTxt = new Paragraph("TC", PdfEstilosHelper.title());
				logoTxt.getFont().setSize(32);
				logoTxt.getFont().setColor(PdfEstilosHelper.PRIMARY);
				hHead.addElement(logoTxt);
			}
			hHead.addElement(Chunk.NEWLINE);

			Paragraph dir = new Paragraph("Dirección: " + direccion, PdfEstilosHelper.title());
			dir.getFont().setSize(8);
			dir.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			dir.setAlignment(Element.ALIGN_LEFT);
			hHead.addElement(dir);

			Paragraph tel = new Paragraph("Tel: +593 984463249", PdfEstilosHelper.title());
			tel.getFont().setSize(8);
			tel.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			tel.setAlignment(Element.ALIGN_LEFT);
			hHead.addElement(tel);

			Paragraph email = new Paragraph("Email: mongaeduardo546@hotmail.com | soportecomsoft@gmail.com", PdfEstilosHelper.title());
			email.getFont().setSize(8);
			email.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			email.setAlignment(Element.ALIGN_LEFT);
			hHead.addElement(email);

			Paragraph lema = new Paragraph("Mantenimiento y Reparacion de Equipos Electronicos", PdfEstilosHelper.title());
			lema.getFont().setSize(11);
			lema.getFont().setStyle(Font.BOLD);
			lema.getFont().setColor(PdfEstilosHelper.PRIMARY);
			lema.setAlignment(Element.ALIGN_LEFT);
			hHead.addElement(lema);
			hHead.addElement(Chunk.NEWLINE);
			header.addCell(hHead);

			// Columna derecha de la fila 1: PROFORMA TÉCNICA + número + datos de emisión
			PdfPCell tipoCell = new PdfPCell();
			tipoCell.setBorder(0);
			tipoCell.setPadding(12);
			tipoCell.setHorizontalAlignment(Element.ALIGN_LEFT);

			Paragraph tipoDoc = new Paragraph("PROFORMA TÉCNICA", PdfEstilosHelper.title());
			tipoDoc.getFont().setSize(13);
			tipoDoc.getFont().setStyle(Font.BOLD);
			tipoDoc.getFont().setColor(PdfEstilosHelper.DARK);
			tipoDoc.setAlignment(Element.ALIGN_LEFT);
			tipoCell.addElement(tipoDoc);

			Paragraph num = new Paragraph("N\u00B0 " + p.getNumero(), PdfEstilosHelper.title());
			num.getFont().setSize(11);
			num.getFont().setStyle(Font.BOLD);
			num.getFont().setColor(PdfEstilosHelper.PRIMARY);
			num.setAlignment(Element.ALIGN_LEFT);
			tipoCell.addElement(num);

			Paragraph emision = new Paragraph("Emisi\u00f3n: " + (p.getFechaEmision() != null ? p.getFechaEmision().format(FMT) : "-"), PdfEstilosHelper.title());
			emision.getFont().setSize(7);
			emision.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			emision.setAlignment(Element.ALIGN_LEFT);
			tipoCell.addElement(emision);

			Paragraph validez = new Paragraph("Validez: " + (p.getValidezDias() != null ? p.getValidezDias() : 7) + " d\u00edas calendario", PdfEstilosHelper.title());
			validez.getFont().setSize(7);
			validez.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			validez.setAlignment(Element.ALIGN_LEFT);
			tipoCell.addElement(validez);

			Paragraph orden = new Paragraph("Orden N\u00B0 " + (p.getOrden() != null ? p.getOrden().getId() : "-"), PdfEstilosHelper.title());
			orden.getFont().setSize(7);
			orden.getFont().setColor(PdfEstilosHelper.TEXT_MUTED);
			orden.setAlignment(Element.ALIGN_LEFT);
			tipoCell.addElement(orden);
			header.addCell(tipoCell);

			// Fila 2: línea decorativa debajo del lema (celda con color PRIMARY)
			PdfPCell lineCell = new PdfPCell();
			lineCell.setBorder(0);
			lineCell.setPadding(0);
			lineCell.setMinimumHeight(4f);
			lineCell.setBackgroundColor(PdfEstilosHelper.PRIMARY);
			header.addCell(lineCell);
			header.addCell(new PdfPCell());

			doc.add(header);

			doc.add(Chunk.NEWLINE);

			// ===== Cliente y Equipo =====
			PdfPTable info = new PdfPTable(2);
			info.setWidthPercentage(100);
			info.setWidths(new float[]{1, 1});
			info.addCell(encabezadoCelda("DATOS DEL CLIENTE"));
			info.addCell(encabezadoCelda("DATOS DEL EQUIPO"));
			OrdenServicioData ord = ordenDe(p);
			info.addCell(valorCelda(ord.cliente, true));
			info.addCell(valorCelda((ord.tipo != null ? ord.tipo : "-") + " | " + (ord.marca != null ? ord.marca : "-"), true));
			info.addCell(valorCelda("C\u00e9dula/RUC: " + (ord.cedula != null ? ord.cedula : "-"), false));
			info.addCell(valorCelda("Serie: " + (ord.serie != null ? ord.serie : "-"), false));
			info.addCell(valorCelda("Tel: " + (ord.telefono != null ? ord.telefono : "-"), false));
			info.addCell(valorCelda("Tipo: " + (ord.tipo != null ? ord.tipo : "-"), false));
			info.addCell(valorCelda("Correo: " + (ord.email != null ? ord.email : "-"), false));
			info.addCell(valorCelda("Estado: " + (p.getEstado() != null ? p.getEstado().name() : "-"), false));
			doc.add(info);

			doc.add(Chunk.NEWLINE);

			// ===== Diagnóstico técnico =====
			PdfPTable diag = new PdfPTable(1);
			diag.setWidthPercentage(100);
			Paragraph dt = new Paragraph("DIAGNÓSTICO TÉCNICO Y TRABAJO A REALIZAR", PdfEstilosHelper.bold());
			dt.getFont().setSize(9);
			dt.getFont().setColor(new java.awt.Color(30, 58, 138));
			PdfPCell dtitle = new PdfPCell(dt);
			dtitle.setBackgroundColor(PdfEstilosHelper.LIGHT);
			dtitle.setBorderWidth(0.5f);
			dtitle.setBorderColor(new java.awt.Color(30, 58, 138));
			dtitle.setPadding(6);
			diag.addCell(dtitle);
			Paragraph db = new Paragraph(p.getObservaciones() != null ? p.getObservaciones() : "Sin diagnóstico registrado.", PdfEstilosHelper.normal());
			db.getFont().setSize(8.5f);
			PdfPCell dbody = new PdfPCell(db);
			dbody.setBorderWidth(0.5f);
			dbody.setBorderColor(new java.awt.Color(30, 58, 138));
			dbody.setPadding(6);
			diag.addCell(dbody);
			doc.add(diag);

			doc.add(Chunk.NEWLINE);

			// ===== Tabla de repuestos y mano de obra =====
			PdfPTable tabla = new PdfPTable(6);
			tabla.setWidthPercentage(100);
			tabla.setWidths(new float[]{0.6f, 1.0f, 2.6f, 2.4f, 1.1f, 1.1f});
			String[] cols = {"Cant.", "Código / Tipo", "Descripción", "Serie", "Precio Unit.", "Subtotal"};
			for (String col : cols) {
				Paragraph ph = new Paragraph(col, PdfEstilosHelper.bold());
				ph.getFont().setColor(java.awt.Color.WHITE);
				ph.getFont().setSize(8);
				PdfPCell hc = new PdfPCell(ph);
				hc.setBackgroundColor(PdfEstilosHelper.DARK);
				hc.setPadding(4);
				tabla.addCell(hc);
			}
			BigDecimal subtotal = BigDecimal.ZERO;
			for (ProformaDetalle d : detalles) {
				BigDecimal cant = BigDecimal.valueOf(d.getCantidad() != null ? d.getCantidad() : 0);
				BigDecimal pu = BigDecimal.valueOf(d.getPrecioUnitario() != null ? d.getPrecioUnitario() : 0.0);
				BigDecimal sub = pu.multiply(cant).setScale(2, RoundingMode.HALF_UP);
				subtotal = subtotal.add(sub);
				tabla.addCell(celdaVal(String.valueOf(d.getCantidad())));
				tabla.addCell(celdaVal((d.getTipo() != null ? d.getTipo().name() : "-") + " | " + (d.getRepuesto() != null && d.getRepuesto().getCodigo() != null ? d.getRepuesto().getCodigo() : "-")));
				tabla.addCell(celdaVal(d.getDescripcion() != null ? d.getDescripcion() : "-"));
				tabla.addCell(celdaVal(seriesTexto(d)));
				tabla.addCell(celdaVal(pu.toString()));
				tabla.addCell(celdaVal(sub.toString()));
			}
			doc.add(tabla);

			doc.add(Chunk.NEWLINE);

			// ===== Totales =====
			BigDecimal sub = p.getSubtotal() != null ? BigDecimal.valueOf(p.getSubtotal()).setScale(2, RoundingMode.HALF_UP) : subtotal;
			BigDecimal iva = p.getIvaMonto() != null ? BigDecimal.valueOf(p.getIvaMonto()).setScale(2, RoundingMode.HALF_UP) : sub.multiply(BigDecimal.valueOf(0.15)).setScale(2, RoundingMode.HALF_UP);
			BigDecimal total = p.getTotal() != null ? BigDecimal.valueOf(p.getTotal()).setScale(2, RoundingMode.HALF_UP) : sub.add(iva).setScale(2, RoundingMode.HALF_UP);
			PdfPTable totales = new PdfPTable(2);
			totales.setWidthPercentage(40);
			totales.setHorizontalAlignment(Element.ALIGN_RIGHT);
			addFilaTotal(totales, "Subtotal 15%:", sub.toString());
			addFilaTotal(totales, "Subtotal 0%:", "0.00");
			addFilaTotal(totales, "Descuento:", "0.00");
			addFilaTotal(totales, "IVA (15%):", iva.toString());
			Paragraph totLabel = new Paragraph("TOTAL A PAGAR (USD):", PdfEstilosHelper.bold());
			totLabel.getFont().setSize(10);
			PdfPCell ttotal = new PdfPCell(totLabel);
			ttotal.setBorder(0);
			ttotal.setPadding(3);
			totales.addCell(ttotal);
			Paragraph totVal = new Paragraph(total.toString(), PdfEstilosHelper.bold());
			totVal.getFont().setSize(11);
			PdfPCell tval = new PdfPCell(totVal);
			tval.setBorder(0);
			tval.setPadding(3);
			totales.addCell(tval);
			doc.add(totales);

			doc.add(Chunk.NEWLINE);

			// ===== Condiciones comerciales =====
			PdfPTable cond = new PdfPTable(1);
			cond.setWidthPercentage(100);
			cond.addCell(encabezadoCelda("CONDICIONES COMERCIALES Y GARANTÍA DE 30 DÍAS"));
			String[] condiciones = {
				"Validez y Precios: Proforma válida por " + (p.getValidezDias() != null ? p.getValidezDias() : 7) + " días; los precios incluyen el 15% de IVA vigente en Ecuador.",
				"Aprobación: Para iniciar la reparación se requiere la aprobación expresa del cliente (presencial, por correo o respondiendo 'Sí, apruebo' vía WhatsApp). En repuestos bajo pedido especial se solicitará un anticipo del 50%.",
				"Garantía Técnica (30 Días): La reparación cuenta con 30 días calendario de garantía contados desde la fecha de entrega del equipo, cubriendo exclusivamente el repuesto reemplazado y la mano de obra detallada en este documento. La garantía queda anulada automáticamente si los sellos de seguridad del taller son rotos o alterados, o si el equipo presenta golpes, variaciones de voltaje, intervención de terceros o rastros de humedad posteriores a la entrega."
			};
			for (String c : condiciones) {
				Paragraph pp = new Paragraph("• " + c, PdfEstilosHelper.small());
				pp.getFont().setSize(7);
				pp.setAlignment(Element.ALIGN_JUSTIFIED);
				PdfPCell cell = new PdfPCell(pp);
				cell.setBorder(0);
				cell.setPaddingBottom(4);
				cond.addCell(cell);
			}
			doc.add(cond);

			doc.add(Chunk.NEWLINE);

			// ===== Firma =====
			PdfPTable firmas = new PdfPTable(1);
			firmas.setWidthPercentage(100);
			PdfPCell fcell = new PdfPCell(new Paragraph("___________________________________", PdfEstilosHelper.small()));
			fcell.setBorder(0);
			fcell.setPaddingTop(10);
			firmas.addCell(fcell);
			PdfPCell flabel = new PdfPCell(new Paragraph("Firma de autorización del cliente / Aprobación digital con fecha", PdfEstilosHelper.small()));
			flabel.setBorder(0);
			firmas.addCell(flabel);
			doc.add(firmas);

			doc.close();
			return baos.toByteArray();
		} catch (Exception e) {
			throw new RuntimeException("Error generando PDF de proforma: " + e.getMessage(), e);
		}
	}

	private static class OrdenServicioData {
		String cliente, cedula, telefono, email, tipo, marca, modelo, serie;
	}

	private OrdenServicioData ordenDe(Proforma p) {
		OrdenServicioData d = new OrdenServicioData();
		if (p.getOrden() != null) {
			d.cliente = p.getOrden().getCliente();
			d.cedula = p.getOrden().getClienteCedula();
			d.telefono = p.getOrden().getClienteTelefono();
			d.email = p.getOrden().getClienteEmail();
			d.tipo = p.getOrden().getEquipoTipo();
			d.marca = p.getOrden().getEquipoMarca();
			d.modelo = p.getOrden().getEquipoModelo();
			d.serie = p.getOrden().getEquipoNumeroSerie();
		}
		return d;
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

	private PdfPCell celdaVal(String texto) {
		Paragraph pp = new Paragraph(texto, PdfEstilosHelper.normal());
		pp.getFont().setSize(8);
		PdfPCell c = new PdfPCell(pp);
		c.setBorderWidth(0.5f);
		c.setBorderColor(PdfEstilosHelper.BORDER);
		c.setPadding(3);
		return c;
	}

	private String seriesTexto(ProformaDetalle d) {
		if (d.getRepuesto() == null || !d.getRepuesto().isRequiereSerie()) {
			return "-";
		}
		if (d.getSeriesAsignadas() == null || d.getSeriesAsignadas().isEmpty()) {
			List<ProductoSerie> disponibles = serieRepo.findByProductoIdAndEstadoOrderByFechaIngresoAsc(d.getRepuesto().getId(), EstadoProductoSerie.DISPONIBLE);
			if (disponibles.isEmpty()) return "SIN SERIE ASIGNADA";
			return "Disponibles: " + disponibles.stream()
					.map(ProductoSerie::getNumeroSerie)
					.filter(s -> s != null && !s.isEmpty())
					.collect(Collectors.joining(", "));
		}
		return d.getSeriesAsignadas().stream()
				.map(s -> s.getNumeroSerie() != null ? s.getNumeroSerie() : "")
				.filter(s -> !s.isEmpty())
				.collect(Collectors.joining(", "));
	}

	private void addFilaTotal(PdfPTable tabla, String label, String valor) {
		Paragraph pl = new Paragraph(label, PdfEstilosHelper.normal());
		pl.getFont().setSize(8);
		PdfPCell l = new PdfPCell(pl);
		l.setBorder(0);
		l.setPadding(2);
		tabla.addCell(l);
		Paragraph pv = new Paragraph(valor, PdfEstilosHelper.normal());
		pv.getFont().setSize(8);
		PdfPCell v = new PdfPCell(pv);
		v.setBorder(0);
		v.setPadding(2);
		v.setHorizontalAlignment(Element.ALIGN_RIGHT);
		tabla.addCell(v);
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