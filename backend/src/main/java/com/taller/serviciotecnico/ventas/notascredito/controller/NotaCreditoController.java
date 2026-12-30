package com.taller.serviciotecnico.ventas.notascredito.controller;

import com.taller.serviciotecnico.ventas.notascredito.pdf.NotaCreditoPdfService;
import com.taller.serviciotecnico.ventas.notascredito.service.NotaCreditoService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notas-credito")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION','CONTADOR')")
public class NotaCreditoController {

    private final NotaCreditoService service;
    private final NotaCreditoPdfService pdfService;

    public NotaCreditoController(NotaCreditoService service, NotaCreditoPdfService pdfService) {
        this.service = service;
        this.pdfService = pdfService;
    }

    @PostMapping("/emitir")
    public ResponseEntity<?> emitir(@RequestBody NotaCreditoService.EmitirRequest req) {
        try {
            NotaCreditoService.EmitirRequest r = req;
            if (r.fechaEmision == null) r.fechaEmision = LocalDateTime.now();
            return ResponseEntity.ok(service.emitir(r));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta) {
        LocalDateTime d = desde != null ? LocalDateTime.parse(desde) : null;
        LocalDateTime h = hasta != null ? LocalDateTime.parse(hasta) : null;
        return ResponseEntity.ok(service.listar(buscar, d, h));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> obtener(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.obtener(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/pdf")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        byte[] b = pdfService.generar(id);
        String filename = "nota-credito-" + id + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(b.length))
                .contentType(MediaType.APPLICATION_PDF)
                .body(b);
    }

    @PostMapping("/{id}/anular")
    public ResponseEntity<?> anular(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        try {
            String usuario = (body != null && body.get("usuario") != null) ? body.get("usuario") : "Sistema";
            service.anular(id, usuario);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
