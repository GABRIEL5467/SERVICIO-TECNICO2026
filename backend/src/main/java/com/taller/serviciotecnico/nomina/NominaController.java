package com.taller.serviciotecnico.nomina;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.taller.serviciotecnico.configuracion.EmpresaConfig;
import com.taller.serviciotecnico.configuracion.EmpresaConfigService;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/nomina")
@PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','RECEPCION')")
public class NominaController {

    private final NominaService nominaService;
    private final NominaPdfService nominaPdfService;
    private final EmpresaConfigService empresaConfigService;

    public NominaController(NominaService nominaService, NominaPdfService nominaPdfService, EmpresaConfigService empresaConfigService) {
        this.nominaService = nominaService;
        this.nominaPdfService = nominaPdfService;
        this.empresaConfigService = empresaConfigService;
    }

    /* ==================== EMPLEADOS ==================== */

    @GetMapping("/empleados")
    public ResponseEntity<?> listarEmpleados(@RequestParam(required = false) String buscar) {
        return ResponseEntity.ok(nominaService.listarEmpleados(buscar));
    }

    @PostMapping("/empleados")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> crearEmpleado(@RequestBody Map<String, Object> request) {
        try {
            return ResponseEntity.ok(nominaService.crearEmpleado(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /* ==================== ROLES DE PAGO ==================== */

    @GetMapping("/roles")
    public ResponseEntity<?> listarRoles(
            @RequestParam(required = false) String periodoMes,
            @RequestParam(required = false) String estado) {
        return ResponseEntity.ok(nominaService.listarRoles(periodoMes, estado));
    }

    @PostMapping("/procesar-empleado")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> procesarEmpleado(@RequestBody Map<String, Object> request) {
        try {
            Long empleadoId = Long.valueOf(request.get("empleadoId").toString());
            String periodoMes = (String) request.get("periodoMes");
            BigDecimal horasExtras = request.get("horasExtrasBonos") != null
                    ? new BigDecimal(request.get("horasExtrasBonos").toString()) : BigDecimal.ZERO;
            BigDecimal decimoTercero = request.get("decimoTerceroRol") != null
                    ? new BigDecimal(request.get("decimoTerceroRol").toString()) : BigDecimal.ZERO;
            BigDecimal decimoCuarto = request.get("decimoCuartoRol") != null
                    ? new BigDecimal(request.get("decimoCuartoRol").toString()) : BigDecimal.ZERO;
            BigDecimal fondosReserva = request.get("fondosReservaRol") != null
                    ? new BigDecimal(request.get("fondosReservaRol").toString()) : BigDecimal.ZERO;
            BigDecimal anticipos = request.get("anticiposPrestamos") != null
                    ? new BigDecimal(request.get("anticiposPrestamos").toString()) : BigDecimal.ZERO;

            return ResponseEntity.ok(nominaService.procesarEmpleado(
                    empleadoId, periodoMes, horasExtras, decimoTercero, decimoCuarto, fondosReserva, anticipos));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/procesar-mes")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> procesarMes(@RequestBody Map<String, Object> request) {
        try {
            String periodoMes = (String) request.get("periodoMes");
            if (periodoMes == null || periodoMes.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "periodoMes es obligatorio (YYYY-MM)"));
            }
            return ResponseEntity.ok(nominaService.procesarMes(periodoMes));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/roles/{id}/pagar")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR')")
    public ResponseEntity<?> marcarPagado(@PathVariable Long id) {
        try {
            nominaService.marcarPagado(id);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /* ==================== PDF ROL DE PAGO INDIVIDUAL ==================== */

    @GetMapping("/roles/{id}")
    public ResponseEntity<?> obtenerRol(@PathVariable Long id) {
        try {
            Map<String, Object> rol = nominaService.obtenerRol(id);
            EmpresaConfig emp = empresaConfigService.get();
            Map<String, Object> resp = new LinkedHashMap<>(rol);
            resp.put("empresaRazonSocial", emp.getRazonSocial());
            resp.put("empresaRuc", emp.getRuc());
            resp.put("empresaDireccion", emp.getDireccionMatriz());
            resp.put("empresaTelefono", emp.getTelefono());
            resp.put("empresaCorreo", emp.getCorreoElectronico());
            return ResponseEntity.ok(resp);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/roles/{id}/pdf")
    @PreAuthorize("hasAnyRole('ADMIN','ADMINISTRADOR','CONTADOR','RECEPCION')")
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        try {
            byte[] pdfBytes = nominaPdfService.generarPdf(id);
            Map<String, Object> rol = nominaService.obtenerRol(id);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "rol_pago_" + rol.get("periodoMes") + "_" + rol.get("empleadoCedula") + ".pdf");
            return ResponseEntity.ok().headers(headers).body(pdfBytes);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
