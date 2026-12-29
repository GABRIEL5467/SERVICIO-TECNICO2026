package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.AuditoriaContableDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AuditoriaContableController {

    private final JdbcTemplate jdbcTemplate;

    public AuditoriaContableController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/auditoria-contable")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AuditoriaContableDto> auditoria() {
        List<String> discrepancias = new ArrayList<>();

        // a) Stock vs Series Disponibles
        List<Map<String, Object>> stockSeries = jdbcTemplate.queryForList(
            "SELECT r.id, r.codigo, r.nombre, r.stock, r.requiere_serie FROM repuestos r WHERE r.requiere_serie = TRUE OR r.requiere_serie = 1");
        for (Map<String, Object> row : stockSeries) {
            Long id = ((Number) row.get("id")).longValue();
            Integer stock = (Integer) row.get("stock");
            Integer countSeries = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM producto_series WHERE repuesto_id = ? AND estado = 'DISPONIBLE'", Integer.class, id);
            if (countSeries == null || !countSeries.equals(stock)) {
                discrepancias.add("Producto " + row.get("codigo") + " (" + row.get("nombre") + "): stock=" + stock + " vs series disponibles=" + countSeries);
            }
        }

        // b) Stock vs Último Kardex
        List<Map<String, Object>> stockKardex = jdbcTemplate.queryForList(
            "SELECT r.id, r.codigo, r.nombre, r.stock FROM repuestos r");
        for (Map<String, Object> row : stockKardex) {
            Long id = ((Number) row.get("id")).longValue();
            Integer stock = (Integer) row.get("stock");
            Map<String, Object> ultimo = jdbcTemplate.queryForObject(
                "SELECT km.stock_nuevo FROM kardex_movimientos km WHERE km.producto_id = ? ORDER BY km.fecha DESC, km.id DESC LIMIT 1",
                (rs, rn) -> {
                    Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("stock_nuevo", rs.getInt("stock_nuevo"));
                    return m;
                }, id);
            Integer stockNuevo = ultimo != null ? ((Number) ultimo.get("stock_nuevo")).intValue() : null;
            if (stockNuevo == null || !stockNuevo.equals(stock)) {
                discrepancias.add("Producto " + row.get("codigo") + " (" + row.get("nombre") + "): stock=" + stock + " vs ultimo kardex stock_nuevo=" + stockNuevo);
            }
        }

        // c) Cuadre IVA 15% en Facturas
        List<Map<String, Object>> ivaCheck = jdbcTemplate.queryForList(
            "SELECT id, numero_factura_completo, subtotal15, subtotal0, valor_iva15, total_factura FROM facturas");
        BigDecimal totalIva = BigDecimal.ZERO;
        for (Map<String, Object> row : ivaCheck) {
            BigDecimal sub15 = toBigDecimal(row.get("subtotal15"));
            BigDecimal sub0 = toBigDecimal(row.get("subtotal0"));
            BigDecimal iva = toBigDecimal(row.get("valor_iva15"));
            BigDecimal total = toBigDecimal(row.get("total_factura"));
            totalIva = totalIva.add(iva);
            BigDecimal calculado = sub15.add(sub0).add(iva);
            if (calculado.subtract(total).abs().compareTo(new BigDecimal("0.02")) > 0) {
                discrepancias.add("Factura " + row.get("numero_factura_completo") + ": subtotal15+subtotal0+iva=" + calculado + " vs total=" + total);
            }
        }

        // d) Cuadre Cartera / Abonos
        List<Map<String, Object>> cartera = jdbcTemplate.queryForList(
            "SELECT f.id, f.numero_factura_completo, f.total_factura, f.monto_pagado, f.saldo_pendiente FROM facturas f");
        BigDecimal totalFacturado = BigDecimal.ZERO;
        BigDecimal totalAbonos = BigDecimal.ZERO;
        BigDecimal totalSaldoPendiente = BigDecimal.ZERO;
        for (Map<String, Object> row : cartera) {
            BigDecimal total = new BigDecimal(row.get("total_factura").toString());
            BigDecimal pagado = row.get("monto_pagado") != null ? new BigDecimal(row.get("monto_pagado").toString()) : BigDecimal.ZERO;
            BigDecimal saldo = row.get("saldo_pendiente") != null ? new BigDecimal(row.get("saldo_pendiente").toString()) : BigDecimal.ZERO;
            totalFacturado = totalFacturado.add(total);
            totalSaldoPendiente = totalSaldoPendiente.add(saldo);

            // suma de abonos
            BigDecimal sumaAbonos = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(monto_abono), 0) FROM abonos_factura WHERE factura_id = ?", BigDecimal.class, ((Number) row.get("id")).longValue());
            totalAbonos = totalAbonos.add(sumaAbonos != null ? sumaAbonos : BigDecimal.ZERO);

            if (total.subtract(pagado).compareTo(saldo) != 0) {
                discrepancias.add("Factura " + row.get("numero_factura_completo") + ": total-pagado=" + total.subtract(pagado) + " vs saldo_pendiente=" + saldo);
            }
            if (pagado.compareTo(sumaAbonos != null ? sumaAbonos : BigDecimal.ZERO) != 0) {
                discrepancias.add("Factura " + row.get("numero_factura_completo") + ": monto_pagado=" + pagado + " vs suma abonos=" + sumaAbonos);
            }
        }

        boolean ok = discrepancias.isEmpty();
        String mensaje = ok ? "Todo cuadrado al centavo. No hay discrepancias contables." : "Se detectaron " + discrepancias.size() + " discrepancia(s) contable(s).";

        return ResponseEntity.ok(new AuditoriaContableDto(ok, mensaje, discrepancias, totalFacturado, totalIva, totalAbonos != null ? totalAbonos : BigDecimal.ZERO, totalSaldoPendiente));
    }

    @PostMapping("/arreglar-saldos")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> arreglarSaldos() {
        // Paso 1: Sincronizar monto_pagado con la suma de abonos_factura (todas las facturas)
        int paso1 = jdbcTemplate.update(
            "UPDATE facturas f "
            + "LEFT JOIN ("
            + "    SELECT factura_id, COALESCE(SUM(monto_abono), 0) as suma_abonos "
            + "    FROM abonos_factura "
            + "    GROUP BY factura_id"
            + ") a ON f.id = a.factura_id "
            + "SET f.monto_pagado = COALESCE(a.suma_abonos, 0)");

        // Paso 2: Recalcular saldo_pendiente y estado_pago (todas las facturas)
        int paso2 = jdbcTemplate.update(
            "UPDATE facturas "
            + "SET saldo_pendiente = total_factura - monto_pagado, "
            + "    estado_pago = CASE "
            + "        WHEN monto_pagado <= 0 THEN 'PENDIENTE' "
            + "        WHEN monto_pagado >= total_factura THEN 'PAGADA' "
            + "        ELSE 'PARCIAL' "
            + "    END");

        int total = paso1 + paso2;
        Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("cuadrado", true);
        resp.put("mensaje", "Se corrigieron " + total + " factura(s) (" + paso1 + " montos pagados, " + paso2 + " saldos pendientes).");
        resp.put("filasAfectadas", total);
        return ResponseEntity.ok(resp);
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        return new BigDecimal(value.toString());
    }
}
