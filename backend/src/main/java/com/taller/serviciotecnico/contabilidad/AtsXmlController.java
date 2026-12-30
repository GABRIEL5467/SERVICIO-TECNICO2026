package com.taller.serviciotecnico.contabilidad;

import com.taller.serviciotecnico.configuracion.EmpresaConfig;
import com.taller.serviciotecnico.configuracion.EmpresaConfigService;
import com.taller.serviciotecnico.ventas.notascredito.model.NotaCredito;
import com.taller.serviciotecnico.ventas.notascredito.repository.NotaCreditoRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.w3c.dom.Document;
import org.w3c.dom.Element;

import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/contabilidad/ats")
@org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR')")
public class AtsXmlController {

    private final EmpresaConfigService empresaConfigService;
    private final NotaCreditoRepository notaCreditoRepository;

    public AtsXmlController(EmpresaConfigService empresaConfigService, NotaCreditoRepository notaCreditoRepository) {
        this.empresaConfigService = empresaConfigService;
        this.notaCreditoRepository = notaCreditoRepository;
    }

    @GetMapping("/xml")
    public ResponseEntity<byte[]> generarXml(@RequestParam int anio, @RequestParam int mes) {
        try {
            EmpresaConfig emp = empresaConfigService.get();
            String ruc = emp.getRuc() != null ? emp.getRuc() : "9999999999999";
            String razonSocial = emp.getRazonSocial() != null ? emp.getRazonSocial() : "EMPRESA";
            // Limpiar tildes y caracteres especiales
            razonSocial = razonSocial.replaceAll("[áàäâ]", "a").replaceAll("[éèëê]", "e")
                .replaceAll("[íìïî]", "i").replaceAll("[óòöô]", "o").replaceAll("[úùüû]", "u")
                .replaceAll("[ñ]", "n").replaceAll("[ÁÀÄÂ]", "A").replaceAll("[ÉÈËÊ]", "E")
                .replaceAll("[ÍÌÏÎ]", "I").replaceAll("[ÓÒÖÔ]", "O").replaceAll("[ÚÙÜÛ]", "U")
                .replaceAll("[Ñ]", "N").replaceAll("[^a-zA-Z0-9 ]", "");

            String mesStr = String.format("%02d", mes);

            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            DocumentBuilder builder = factory.newDocumentBuilder();
            Document doc = builder.newDocument();

            Element iva = doc.createElement("iva");
            iva.setAttribute("version", "1.0.0");
            doc.appendChild(iva);

            Element tipoIdInformante = doc.createElement("TipoIDInformante");
            tipoIdInformante.setTextContent("R");
            iva.appendChild(tipoIdInformante);

            Element idInformante = doc.createElement("IdInformante");
            idInformante.setTextContent(ruc);
            iva.appendChild(idInformante);

            Element razonSocialEl = doc.createElement("razonSocial");
            razonSocialEl.setTextContent(razonSocial);
            iva.appendChild(razonSocialEl);

            Element anioEl = doc.createElement("Anio");
            anioEl.setTextContent(String.valueOf(anio));
            iva.appendChild(anioEl);

            Element mesEl = doc.createElement("Mes");
            mesEl.setTextContent(mesStr);
            iva.appendChild(mesEl);

            Element numEstabRuc = doc.createElement("numEstabRuc");
            numEstabRuc.setTextContent("001");
            iva.appendChild(numEstabRuc);

            Element totalVentas = doc.createElement("totalVentas");
            totalVentas.setTextContent("0.00");
            iva.appendChild(totalVentas);

            // Seccion compras
            Element compras = doc.createElement("compras");
            iva.appendChild(compras);

            // Seccion ventas
            Element ventas = doc.createElement("ventas");
            iva.appendChild(ventas);

            BigDecimal montoTotalVentas = BigDecimal.ZERO;
            LocalDateTime desde = LocalDate.of(anio, mes, 1).atStartOfDay();
            LocalDateTime hasta = desde.plusMonths(1).minusSeconds(1);
            List<NotaCredito> notasMes = notaCreditoRepository.findByFechaEmisionBetween(desde, hasta);
            DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd");
            for (NotaCredito nc : notasMes) {
                Element venta = doc.createElement("venta");
                ventas.appendChild(venta);

                Element f = doc.createElement("fechaEmision");
                f.setTextContent(nc.getFechaEmision() != null ? nc.getFechaEmision().format(dtf) : LocalDate.now().format(dtf));
                venta.appendChild(f);

                Element codDoc = doc.createElement("codDoc");
                codDoc.setTextContent("04");
                venta.appendChild(codDoc);

                Element numEstab = doc.createElement("numEstab");
                numEstab.setTextContent(nc.getEstablecimiento() != null ? nc.getEstablecimiento() : "001");
                venta.appendChild(numEstab);

                Element numPtoEmi = doc.createElement("numPtoEmi");
                numPtoEmi.setTextContent(nc.getPuntoEmision() != null ? nc.getPuntoEmision() : "001");
                venta.appendChild(numPtoEmi);

                Element secuencial = doc.createElement("secuencial");
                secuencial.setTextContent(nc.getSecuencial() != null ? nc.getSecuencial() : "000000001");
                venta.appendChild(secuencial);

                Element auth = doc.createElement("autorizacion");
                auth.setTextContent(nc.getNumeroAutorizacionSri() != null ? nc.getNumeroAutorizacionSri() : "PENDIENTE");
                venta.appendChild(auth);

                Element monto = doc.createElement("montoTotal");
                monto.setTextContent(nc.getTotal() != null ? nc.getTotal().toString() : "0.00");
                venta.appendChild(monto);

                montoTotalVentas = montoTotalVentas.add(nc.getTotal() != null ? nc.getTotal() : BigDecimal.ZERO);
            }

            Element totalVentasEl = doc.createElement("totalVentas");
            totalVentasEl.setTextContent(montoTotalVentas.setScale(2, RoundingMode.HALF_UP).toPlainString());
            iva.appendChild(totalVentasEl);

            // Seccion ventas establecimiento
            Element ventasEstab = doc.createElement("ventasEstablecimiento");
            Element ventaEst = doc.createElement("ventaEst");
            Element codEstab = doc.createElement("codEstab");
            codEstab.setTextContent("001");
            ventaEst.appendChild(codEstab);
            Element ventasEstabTotal = doc.createElement("ventasEstab");
            ventasEstabTotal.setTextContent("0.00");
            ventaEst.appendChild(ventasEstabTotal);
            ventasEstab.appendChild(ventaEst);
            iva.appendChild(ventasEstab);

            // Transform to XML string
            TransformerFactory tf = TransformerFactory.newInstance();
            Transformer transformer = tf.newTransformer();
            transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
            transformer.setOutputProperty(OutputKeys.INDENT, "yes");
            transformer.setOutputProperty(OutputKeys.STANDALONE, "yes");

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            transformer.transform(new DOMSource(doc), new StreamResult(baos));
            byte[] xmlBytes = baos.toByteArray();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_XML);
            headers.setContentDispositionFormData("attachment", "AT" + anio + mesStr + ".xml");
            return ResponseEntity.ok().headers(headers).body(xmlBytes);

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }
}
