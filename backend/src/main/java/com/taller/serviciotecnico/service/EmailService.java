package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.model.OrdenRepuesto;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.model.Proforma;
import com.taller.serviciotecnico.model.ProformaDetalle;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class EmailService {

	private final JavaMailSender mailSender;

	@Value("${app.mail.from:noreply@serviciotecnico.local}")
	private String from;

	public EmailService(JavaMailSender mailSender) {
		this.mailSender = mailSender;
	}

	public void enviarNotificacionOrdenCreada(OrdenServicio orden) {
		String emailCliente = orden.getClienteEmail();
		if (emailCliente == null || emailCliente.isBlank()) {
			return;
		}

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(from);
			helper.setTo(emailCliente);
			helper.setSubject("Orden de Servicio Registrada - #" + orden.getId());

			String html = construirHtmlNotificacion(orden);
			helper.setText(html, true);

			mailSender.send(message);
		} catch (MessagingException e) {
			throw new RuntimeException("Error enviando email de notificacion: " + e.getMessage(), e);
		}
	}

	public void enviarPdfOrden(OrdenServicio orden, byte[] pdfBytes) {
		String emailCliente = orden.getClienteEmail();
		if (emailCliente == null || emailCliente.isBlank()) {
			throw new RuntimeException("El cliente no tiene email registrado");
		}

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(from);
			helper.setTo(emailCliente);
			helper.setSubject("Comprobante de Recepcion - Orden #" + orden.getId());

			String html = construirHtmlPdf(orden);
			helper.setText(html, true);

			helper.addAttachment("recepcion-orden-" + orden.getId() + ".pdf", new org.springframework.core.io.ByteArrayResource(pdfBytes), "application/pdf");

			mailSender.send(message);
		} catch (MessagingException e) {
			throw new RuntimeException("Error enviando PDF por email: " + e.getMessage(), e);
		}
	}

	private String construirHtmlPdf(OrdenServicio orden) {
		DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
		String fechaStr = orden.getFechaCreacion() != null
				? orden.getFechaCreacion().format(fmt)
				: "-";

		List<OrdenRepuesto> repuestos = orden.getOrdenRepuestos() != null ? orden.getOrdenRepuestos() : java.util.Collections.emptyList();
		List<String> repuestoRows = repuestos.stream()
				.map(r -> "<tr>"
						+ "<td style='border:1px solid #cbd5e1;padding:8px;text-align:left;'>" + (r.getRepuesto() != null ? r.getRepuesto().getNombre() : "Repuesto") + "</td>"
						+ "<td style='border:1px solid #cbd5e1;padding:8px;text-align:center;'>" + (r.getCantidad() != null ? r.getCantidad() : 0) + "</td>"
						+ "<td style='border:1px solid #cbd5e1;padding:8px;text-align:right;'>$" + (r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0) + "</td>"
						+ "<td style='border:1px solid #cbd5e1;padding:8px;text-align:right;'>$" + ((r.getCantidad() != null ? r.getCantidad() : 0) * (r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0)) + "</td>"
						+ "</tr>")
				.collect(Collectors.toList());

		String repuestosHtml = repuestoRows.isEmpty()
				? "<tr><td colspan='4' style='border:1px solid #cbd5e1;padding:8px;text-align:center;color:#64748b;'>Sin repuestos asignados</td></tr>"
				: String.join("", repuestoRows);

		Double total = orden.getOrdenRepuestos() != null
				? orden.getOrdenRepuestos().stream().mapToDouble(r -> (r.getCantidad() != null ? r.getCantidad() : 0) * (r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0)).sum()
				: 0d;

		StringBuilder sb = new StringBuilder();
		sb.append("<!DOCTYPE html>");
		sb.append("<html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><style>");
		sb.append("body{font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;line-height:1.6;color:#1e293b;margin:0;padding:0;background:#f1f5f9;}");
		sb.append(".wrapper{width:100%;padding:20px;background:#f1f5f9;}");
		sb.append(".container{max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -1px rgba(0,0,0,0.06);}");
		sb.append(".header{background:#ffffff;color:#0f172a;padding:30px 24px;text-align:center;border-bottom:4px solid #2563eb;}");
		sb.append(".header h1{margin:0;font-size:26px;font-weight:800;color:#0f172a;letter-spacing:-0.5px;}");
		sb.append(".header p{margin:6px 0 0;color:#475569;font-size:14px;}");
		sb.append(".header .subtitle{display:block;margin:8px 0 0;font-size:15px;color:#0f172a;font-weight:600;opacity:1;letter-spacing:0.2px;}");
		sb.append(".content{padding:24px;}");
		sb.append(".greeting{font-size:16px;font-weight:600;margin-bottom:12px;}");
		sb.append(".intro{color:#475569;margin-bottom:20px;font-size:14px;}");
		sb.append(".section-title{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#475569;margin:18px 0 10px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;}");
		sb.append(".info-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".info-table td{border:1px solid #e2e8f0;padding:10px 12px;vertical-align:top;}");
		sb.append(".info-table td.label{width:34%;background:#f8fafc;font-weight:600;color:#475569;font-size:13px;}");
		sb.append(".repuestos-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".repuestos-table th{background:#1e3a8a;color:#ffffff;font-size:12px;text-align:left;padding:10px 12px;border:1px solid #1e3a8a;text-transform:uppercase;letter-spacing:0.3px;}");
		sb.append(".repuestos-table th.text-right{text-align:right;}");
		sb.append(".repuestos-table td{border:1px solid #e2e8f0;padding:10px 12px;font-size:13px;}");
		sb.append(".repuestos-table td.text-right{text-align:right;}");
		sb.append(".total-row{background:#f1f5f9;font-weight:700;font-size:14px;color:#1e3a8a;}");
		sb.append(".total-row td{text-align:right;padding:12px;border:1px solid #cbd5e1;}");
		sb.append(".footer{background:#f8fafc;padding:20px 24px;border-top:1px solid #e2e8f0;text-align:center;color:#64748b;font-size:12px;}");
		sb.append(".footer .brand{font-weight:700;color:#1e3a8a;display:block;margin-bottom:4px;}");
		sb.append(".btn{display:inline-block;background:#1e3a8a;color:#ffffff;padding:10px 20px;text-decoration:none;border-radius:6px;font-weight:600;font-size:13px;margin-top:16px;}");
		sb.append("</style></head><body>");
		sb.append("<div class='wrapper'>");
		sb.append("<div class='container'>");
		sb.append("<div class='header'>");
		sb.append("<h1>Soporte COMSOFT</h1>");
		sb.append("<p class='subtitle'>Comprobante de Recepcion - Orden de Servicio</p>");
		sb.append("</div>");
		sb.append("<div class='content'>");
		sb.append("<p class='greeting'>Hola <strong>").append(escapeHtml(orden.getCliente())).append("</strong>,</p>");
		sb.append("<p class='intro'>Te enviamos el comprobante de recepcion de tu orden de servicio. Adjuntamos el PDF con el detalle completo.</p>");
		sb.append("<div class='section-title'>Datos de la Orden</div>");
		sb.append("<table class='info-table'>");
		sb.append("<tr><td class='label'>Numero de Orden</td><td>#").append(orden.getId()).append("</td></tr>");
		sb.append("<tr><td class='label'>Fecha de Ingreso</td><td>").append(fechaStr).append("</td></tr>");
		sb.append("<tr><td class='label'>Estado</td><td>").append(orden.getEstado().name()).append("</td></tr>");
		sb.append("<tr><td class='label'>Descripcion</td><td>").append(escapeHtml(orden.getDescripcion() != null ? orden.getDescripcion() : "-")).append("</td></tr>");
		if (orden.getEquipoTipo() != null || orden.getEquipoMarca() != null || orden.getEquipoModelo() != null) {
			sb.append("<tr><td class='label'>Equipo</td><td>")
					.append(escapeHtml(orden.getEquipoTipo() != null ? orden.getEquipoTipo() : "-"))
					.append(" ").append(escapeHtml(orden.getEquipoMarca() != null ? orden.getEquipoMarca() : ""))
					.append(" ").append(escapeHtml(orden.getEquipoModelo() != null ? orden.getEquipoModelo() : ""))
					.append("</td></tr>");
		}
		if (orden.getClienteTelefono() != null) {
			sb.append("<tr><td class='label'>Telefono</td><td>").append(escapeHtml(orden.getClienteTelefono())).append("</td></tr>");
		}
		if (orden.getClienteDireccion() != null) {
			sb.append("<tr><td class='label'>Direccion</td><td>").append(escapeHtml(orden.getClienteDireccion())).append("</td></tr>");
		}
		sb.append("</table>");
		sb.append("<div class='section-title'>Repuestos y Cotizacion</div>");
		sb.append("<table class='repuestos-table'>");
		sb.append("<thead><tr><th>Producto</th><th style='text-align:center;'>Cantidad</th><th style='text-align:right;'>Precio Unit.</th><th style='text-align:right;'>Subtotal</th></tr></thead>");
		sb.append("<tbody>").append(repuestosHtml).append("</tbody>");
		sb.append("<tr class='total-row'><td colspan='3'>Total de la Orden</td><td>$").append(String.format("%.2f", total)).append("</td></tr>");
		sb.append("</table>");
		sb.append("<a href='mailto:").append(from).append("?subject=Consulta%20-%20Orden%20%23").append(orden.getId()).append("' class='btn'>Contactar Soporte</a>");
		sb.append("</div>");
		sb.append("<div class='footer'>");
		sb.append("<span class='brand'>Soporte COMSOFT</span>");
		sb.append("Sistema de Gestion de Ordenes de Servicio &bull; Gracias por confiar en nosotros.");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</body></html>");
		return sb.toString();
	}

	private String construirHtmlNotificacion(OrdenServicio orden) {
		DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
		String fechaStr = orden.getFechaCreacion() != null
				? orden.getFechaCreacion().format(fmt)
				: "-";

		List<OrdenRepuesto> repuestos = orden.getOrdenRepuestos() != null ? orden.getOrdenRepuestos() : java.util.Collections.emptyList();
		List<String> repuestoRows = repuestos.stream()
				.map(r -> "<tr>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:left;'>" + (r.getRepuesto() != null ? r.getRepuesto().getNombre() : "Repuesto") + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:center;'>" + (r.getCantidad() != null ? r.getCantidad() : 0) + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:right;'>$" + (r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0) + "</td>"
						+ "</tr>")
				.collect(Collectors.toList());

		String repuestosHtml = repuestoRows.isEmpty()
				? "<tr><td colspan='3' style='border:1px solid #e2e8f0;padding:8px;text-align:center;color:#64748b;'>Sin repuestos asignados</td></tr>"
				: String.join("", repuestoRows);

		Double total = orden.getOrdenRepuestos() != null
				? orden.getOrdenRepuestos().stream().mapToDouble(r -> (r.getCantidad() != null ? r.getCantidad() : 0) * (r.getPrecioUnitario() != null ? r.getPrecioUnitario() : 0)).sum()
				: 0d;

		StringBuilder sb = new StringBuilder();
		sb.append("<!DOCTYPE html>");
		sb.append("<html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><style>");
		sb.append("body{font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;line-height:1.6;color:#1e293b;margin:0;padding:0;background:#f1f5f9;}");
		sb.append(".wrapper{width:100%;padding:20px;background:#f1f5f9;}");
		sb.append(".container{max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -1px rgba(0,0,0,0.06);}");
		sb.append(".header{background:#ffffff;color:#0f172a;padding:30px 24px;text-align:center;border-bottom:4px solid #2563eb;}");
		sb.append(".header h1{margin:0;font-size:26px;font-weight:800;color:#0f172a;letter-spacing:-0.5px;}");
		sb.append(".header p{margin:6px 0 0;color:#475569;font-size:14px;}");
		sb.append(".header .subtitle{display:block;margin:8px 0 0;font-size:15px;color:#0f172a;font-weight:600;opacity:1;letter-spacing:0.2px;}");
		sb.append(".content{padding:24px;}");
		sb.append(".greeting{font-size:16px;font-weight:600;margin-bottom:12px;}");
		sb.append(".intro{color:#475569;margin-bottom:20px;font-size:14px;}");
		sb.append(".section-title{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#475569;margin:18px 0 10px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;}");
		sb.append(".info-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".info-table td{border:1px solid #e2e8f0;padding:10px 12px;vertical-align:top;}");
		sb.append(".info-table td.label{width:34%;background:#f8fafc;font-weight:600;color:#475569;font-size:13px;}");
		sb.append(".repuestos-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".repuestos-table th{background:#1e3a8a;color:#ffffff;font-size:12px;text-align:left;padding:10px 12px;border:1px solid #1e3a8a;text-transform:uppercase;letter-spacing:0.3px;}");
		sb.append(".repuestos-table th.text-right{text-align:right;}");
		sb.append(".repuestos-table td{border:1px solid #e2e8f0;padding:10px 12px;font-size:13px;}");
		sb.append(".repuestos-table td.text-right{text-align:right;}");
		sb.append(".total-row{background:#f1f5f9;font-weight:700;font-size:14px;color:#1e3a8a;}");
		sb.append(".total-row td{text-align:right;padding:12px;border:1px solid #cbd5e1;}");
		sb.append(".footer{background:#f8fafc;padding:20px 24px;border-top:1px solid #e2e8f0;text-align:center;color:#64748b;font-size:12px;}");
		sb.append(".footer .brand{font-weight:700;color:#1e3a8a;display:block;margin-bottom:4px;}");
		sb.append(".btn{display:inline-block;background:#1e3a8a;color:#ffffff;padding:10px 20px;text-decoration:none;border-radius:6px;font-weight:600;font-size:13px;margin-top:16px;}");
		sb.append("</style></head><body>");
		sb.append("<div class='wrapper'>");
		sb.append("<div class='container'>");
		sb.append("<div class='header'>");
		sb.append("<h1>Soporte COMSOFT</h1>");
		sb.append("<p class='subtitle'>Orden de Servicio Registrada</p>");
		sb.append("</div>");
		sb.append("<div class='content'>");
		sb.append("<p class='greeting'>Hola <strong>").append(escapeHtml(orden.getCliente())).append("</strong>,</p>");
		sb.append("<p class='intro'>Se ha registrado tu orden de servicio en nuestro sistema. A continuacion encontraras los detalles de ingreso.</p>");
		sb.append("<div class='section-title'>Datos de la Orden</div>");
		sb.append("<table class='info-table'>");
		sb.append("<tr><td class='label'>Numero de Orden</td><td>#").append(orden.getId()).append("</td></tr>");
		sb.append("<tr><td class='label'>Fecha de Ingreso</td><td>").append(fechaStr).append("</td></tr>");
		sb.append("<tr><td class='label'>Estado</td><td>").append(orden.getEstado().name()).append("</td></tr>");
		sb.append("<tr><td class='label'>Descripcion</td><td>").append(escapeHtml(orden.getDescripcion() != null ? orden.getDescripcion() : "-")).append("</td></tr>");
		if (orden.getEquipoTipo() != null || orden.getEquipoMarca() != null || orden.getEquipoModelo() != null) {
			sb.append("<tr><td class='label'>Equipo</td><td>")
					.append(escapeHtml(orden.getEquipoTipo() != null ? orden.getEquipoTipo() : "-"))
					.append(" ").append(escapeHtml(orden.getEquipoMarca() != null ? orden.getEquipoMarca() : ""))
					.append(" ").append(escapeHtml(orden.getEquipoModelo() != null ? orden.getEquipoModelo() : ""))
					.append("</td></tr>");
		}
		if (orden.getClienteTelefono() != null) {
			sb.append("<tr><td class='label'>Telefono</td><td>").append(escapeHtml(orden.getClienteTelefono())).append("</td></tr>");
		}
		if (orden.getClienteDireccion() != null) {
			sb.append("<tr><td class='label'>Direccion</td><td>").append(escapeHtml(orden.getClienteDireccion())).append("</td></tr>");
		}
		sb.append("</table>");
		if (orden.getOrdenRepuestos() != null && !orden.getOrdenRepuestos().isEmpty()) {
			sb.append("<div class='section-title'>Repuestos Asignados</div>");
			sb.append("<table class='repuestos-table'>");
			sb.append("<thead><tr><th>Producto</th><th style='text-align:center;'>Cantidad</th><th style='text-align:right;'>Precio Unit.</th></tr></thead>");
			sb.append("<tbody>").append(repuestosHtml).append("</tbody>");
			sb.append("<tr class='total-row'><td colspan='2'>Total</td><td>$").append(String.format("%.2f", total)).append("</td></tr>");
			sb.append("</table>");
		}
		sb.append("<p>Gracias por confiar en Soporte COMSOFT. Te mantendremos informado sobre el avance de tu reparacion.</p>");
		sb.append("<a href='mailto:").append(from).append("?subject=Consulta%20-%20Orden%20%23").append(orden.getId()).append("' class='btn'>Contactar Soporte</a>");
		sb.append("</div>");
		sb.append("<div class='footer'>");
		sb.append("<span class='brand'>Soporte COMSOFT</span>");
		sb.append("Sistema de Gestion de Ordenes de Servicio &bull; Gracias por confiar en nosotros.");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</body></html>");
		return sb.toString();
	}

	public void enviarProformaOrden(Proforma proforma, byte[] pdfBytes) {
		String emailCliente = proforma.getOrden() != null ? proforma.getOrden().getClienteEmail() : null;
		if (emailCliente == null || emailCliente.isBlank()) {
			throw new RuntimeException("El cliente no tiene email registrado");
		}

		try {
			MimeMessage message = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
			helper.setFrom(from);
			helper.setTo(emailCliente);
			helper.setSubject("Proforma / Cotizacion - " + proforma.getNumero());

			String html = construirHtmlProforma(proforma);
			helper.setText(html, true);

			helper.addAttachment("proforma-" + proforma.getNumero() + ".pdf", new org.springframework.core.io.ByteArrayResource(pdfBytes), "application/pdf");

			mailSender.send(message);
		} catch (MessagingException e) {
			throw new RuntimeException("Error enviando proforma por email: " + e.getMessage(), e);
		}
	}

	private String construirHtmlProforma(Proforma proforma) {
		DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
		var orden = proforma.getOrden();
		String fechaEmision = proforma.getFechaEmision() != null ? proforma.getFechaEmision().format(fmt) : "-";
		String fechaValidez = proforma.getFechaValidez() != null ? proforma.getFechaValidez().format(fmt) : "-";

		List<ProformaDetalle> detalles = proforma.getDetalles() != null ? proforma.getDetalles() : java.util.Collections.emptyList();
		List<String> detalleRows = detalles.stream()
				.map(d -> "<tr>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:left;'>" + escapeHtml(d.getDescripcion()) + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:left;'>" + (d.getTipo() != null ? (d.getTipo().name().equals("MANO_DE_OBRA") ? "Mano de Obra" : "Repuesto") : "-") + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:center;'>" + (d.getCantidad() != null ? d.getCantidad() : 0) + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:right;'>$" + (d.getPrecioUnitario() != null ? d.getPrecioUnitario() : 0) + "</td>"
						+ "<td style='border:1px solid #e2e8f0;padding:8px;text-align:right;'>$" + (d.getSubtotal() != null ? d.getSubtotal() : 0) + "</td>"
						+ "</tr>")
				.collect(Collectors.toList());

		String detallesHtml = detalleRows.isEmpty()
				? "<tr><td colspan='5' style='border:1px solid #e2e8f0;padding:8px;text-align:center;color:#64748b;'>Sin detalles asignados</td></tr>"
				: String.join("", detalleRows);

		StringBuilder sb = new StringBuilder();
		sb.append("<!DOCTYPE html>");
		sb.append("<html><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width, initial-scale=1.0'><style>");
		sb.append("body{font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;line-height:1.6;color:#1e293b;margin:0;padding:0;background:#f1f5f9;}");
		sb.append(".wrapper{width:100%;padding:20px;background:#f1f5f9;}");
		sb.append(".container{max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -1px rgba(0,0,0,0.06);}");
		sb.append(".header{background:#ffffff;color:#0f172a;padding:30px 24px;text-align:center;border-bottom:4px solid #2563eb;}");
		sb.append(".header h1{margin:0;font-size:26px;font-weight:800;color:#0f172a;letter-spacing:-0.5px;}");
		sb.append(".header p{margin:6px 0 0;color:#475569;font-size:14px;}");
		sb.append(".header .subtitle{display:block;margin:8px 0 0;font-size:15px;color:#0f172a;font-weight:600;opacity:1;letter-spacing:0.2px;}");
		sb.append(".content{padding:24px;}");
		sb.append(".greeting{font-size:16px;font-weight:600;margin-bottom:12px;}");
		sb.append(".intro{color:#475569;margin-bottom:20px;font-size:14px;}");
		sb.append(".section-title{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#475569;margin:18px 0 10px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;}");
		sb.append(".info-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".info-table td{border:1px solid #e2e8f0;padding:10px 12px;vertical-align:top;}");
		sb.append(".info-table td.label{width:34%;background:#f8fafc;font-weight:600;color:#475569;font-size:13px;}");
		sb.append(".detalles-table{width:100%;border-collapse:collapse;margin-bottom:16px;}");
		sb.append(".detalles-table th{background:#1e3a8a;color:#ffffff;font-size:12px;text-align:left;padding:10px 12px;border:1px solid #1e3a8a;text-transform:uppercase;letter-spacing:0.3px;}");
		sb.append(".detalles-table th.text-right{text-align:right;}");
		sb.append(".detalles-table td{border:1px solid #e2e8f0;padding:10px 12px;font-size:13px;}");
		sb.append(".detalles-table td.text-right{text-align:right;}");
		sb.append(".detalles-table td.text-center{text-align:center;}");
		sb.append(".total-row{background:#f1f5f9;font-weight:700;font-size:14px;color:#1e3a8a;}");
		sb.append(".total-row td{text-align:right;padding:12px;border:1px solid #cbd5e1;}");
		sb.append(".footer{background:#f8fafc;padding:20px 24px;border-top:1px solid #e2e8f0;text-align:center;color:#64748b;font-size:12px;}");
		sb.append(".footer .brand{font-weight:700;color:#0f172a;display:block;margin-bottom:4px;}");
		sb.append(".btn{display:inline-block;background:#1e3a8a;color:#ffffff;padding:10px 20px;text-decoration:none;border-radius:6px;font-weight:600;font-size:13px;margin-top:16px;}");
		sb.append("</style></head><body>");
		sb.append("<div class='wrapper'>");
		sb.append("<div class='container'>");
		sb.append("<div class='header'>");
		sb.append("<h1>Soporte COMSOFT</h1>");
		sb.append("<p class='subtitle'>Proforma / Cotizacion</p>");
		sb.append("</div>");
		sb.append("<div class='content'>");
		sb.append("<p class='greeting'>Hola <strong>").append(escapeHtml(orden != null ? orden.getCliente() : "Cliente")).append("</strong>,</p>");
		sb.append("<p class='intro'>Te enviamos la proforma / cotizacion generada para tu orden de servicio. Adjuntamos el PDF con el detalle completo.</p>");
		sb.append("<div class='section-title'>Datos de la Proforma</div>");
		sb.append("<table class='info-table'>");
		sb.append("<tr><td class='label'>Numero de Proforma</td><td>").append(escapeHtml(proforma.getNumero())).append("</td></tr>");
		if (orden != null) {
			sb.append("<tr><td class='label'>Orden de Servicio</td><td>#").append(orden.getId()).append(" - ").append(escapeHtml(orden.getCliente())).append("</td></tr>");
		}
		sb.append("<tr><td class='label'>Fecha de Emision</td><td>").append(fechaEmision).append("</td></tr>");
		sb.append("<tr><td class='label'>Validez</td><td>").append(fechaValidez).append("</td></tr>");
		sb.append("<tr><td class='label'>Estado</td><td>").append(proforma.getEstado() != null ? proforma.getEstado().name() : "BORRADOR").append("</td></tr>");
		if (orden != null && orden.getClienteEmail() != null) {
			sb.append("<tr><td class='label'>Email Cliente</td><td>").append(escapeHtml(orden.getClienteEmail())).append("</td></tr>");
		}
		sb.append("</table>");
		sb.append("<div class='section-title'>Detalle de la Cotizacion</div>");
		sb.append("<table class='detalles-table'>");
		sb.append("<thead><tr><th>Descripcion</th><th>Tipo</th><th style='text-align:center;'>Cantidad</th><th style='text-align:right;'>Precio Unit.</th><th style='text-align:right;'>Subtotal</th></tr></thead>");
		sb.append("<tbody>").append(detallesHtml).append("</tbody>");
		sb.append("<tr class='total-row'><td colspan='4'>Subtotal</td><td>$").append(String.format("%.2f", proforma.getSubtotal() != null ? proforma.getSubtotal() : 0)).append("</td></tr>");
		sb.append("<tr class='total-row'><td colspan='4'>IVA (").append(proforma.getIvaPorcentaje() != null ? proforma.getIvaPorcentaje() : 15).append("%)</td><td>$").append(String.format("%.2f", proforma.getIvaMonto() != null ? proforma.getIvaMonto() : 0)).append("</td></tr>");
		sb.append("<tr class='total-row'><td colspan='4'>TOTAL</td><td>$").append(String.format("%.2f", proforma.getTotal() != null ? proforma.getTotal() : 0)).append("</td></tr>");
		sb.append("</table>");
		if (proforma.getObservaciones() != null && !proforma.getObservaciones().isBlank()) {
			sb.append("<div class='section-title'>Observaciones</div>");
			sb.append("<p style='border:1px solid #e2e8f0;background:#f8fafc;padding:12px;border-radius:6px;color:#475569;'>").append(escapeHtml(proforma.getObservaciones())).append("</p>");
		}
		sb.append("<a href='mailto:").append(from).append("?subject=Consulta%20-%20Proforma%20").append(escapeHtml(proforma.getNumero())).append("' class='btn'>Contactar Soporte</a>");
		sb.append("</div>");
		sb.append("<div class='footer'>");
		sb.append("<span class='brand'>Soporte COMSOFT</span>");
		sb.append("Sistema de Gestion de Ordenes de Servicio &bull; Gracias por confiar en nosotros.");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</div>");
		sb.append("</body></html>");
		return sb.toString();
	}

	private String escapeHtml(String value) {
		if (value == null) return "-";
		return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
	}
}
