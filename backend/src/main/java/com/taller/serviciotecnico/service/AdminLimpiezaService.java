package com.taller.serviciotecnico.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminLimpiezaService {

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public Map<String, Object> reiniciarDatosPrueba(String confirmacionTexto) {
        if (!"REINICIAR PRODUCCION".equals(confirmacionTexto)) {
            throw new IllegalArgumentException("Confirmacion incorrecta. Debe escribir exactamente REINICIAR PRODUCCION.");
        }

        // Desactivar temporalmente las FK para poder borrar en cualquier orden
        entityManager.createNativeQuery("SET FOREIGN_KEY_CHECKS = 0").executeUpdate();

        // Orden seguro: tablas hijas primero, padres despues (FK desactivadas igualmente)
        List<String> tablasLimpiar = List.of(
                // Contabilidad (dejar plan_cuentas intacto con 67 cuentas)
                "asiento_detalles",
                "asientos_contables",

                // Notas de credito (modulo nuevo SRI tipo 04)
                "nota_credito_items",
                "notas_credito",

                // Retenciones y Tesoreria
                "comprobante_retencion",
                "movimiento_tesoreria",

                // Nomina (modulo nuevo)
                "nomina_roles_pago",
                "nomina_empleados",

                // Gastos y cierres de caja
                "gastos_operativos",
                "cierres_caja",

                // Garantias a proveedores (RMA)
                "garantias_proveedor_rma",

                // Facturacion y cartera
                "abonos_factura",
                "cuotas_credito",
                "factura_detalles",
                "facturas",

                // Proformas y ordenes
                "proforma_detalles",
                "proformas",
                "orden_repuestos",
                "ordenes_servicio",

                // Inventario y compras
                "kardex_movimientos",
                "producto_series",
                "compra_factura",
                "repuestos"
        );

        // Eliminar todos los datos de las tablas transaccionales
        for (String tabla : tablasLimpiar) {
            entityManager.createNativeQuery("DELETE FROM " + tabla).executeUpdate();
        }

        // Eliminar clientes excepto Consumidor Final (9999999999999)
        entityManager.createNativeQuery("DELETE FROM clientes WHERE numero_identificacion <> '9999999999999'").executeUpdate();

        // Reiniciar AUTO_INCREMENT = 1 en todas las tablas limpiadas
        for (String tabla : tablasLimpiar) {
            entityManager.createNativeQuery("ALTER TABLE " + tabla + " AUTO_INCREMENT = 1").executeUpdate();
        }
        entityManager.createNativeQuery("ALTER TABLE clientes AUTO_INCREMENT = 1").executeUpdate();

        // Reactivar FK
        entityManager.createNativeQuery("SET FOREIGN_KEY_CHECKS = 1").executeUpdate();

        Map<String, Object> resultado = new LinkedHashMap<>();
        resultado.put("mensaje", "Datos de prueba reiniciados correctamente. Sistema listo para produccion (SOP0001 y 001-001-000000001).");
        resultado.put("tablasLimpiadas", tablasLimpiar.size() + 1);
        resultado.put("consumidorFinalPreservado", true);
        resultado.put("usuariosIntactos", true);
        return resultado;
    }
}
