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

        List<String> tablasLimpiar = List.of(
                "abonos_factura",
                "cuotas_credito",
                "factura_detalles",
                "facturas",
                "proforma_detalles",
                "proformas",
                "orden_repuestos",
                "ordenes_servicio",
                "kardex_movimientos",
                "producto_series",
                "compra_factura",
                "repuestos"
        );

        // Eliminar todos los datos de las tablas (excepto clientes y usuarios)
        for (String tabla : tablasLimpiar) {
            entityManager.createNativeQuery("DELETE FROM " + tabla).executeUpdate();
        }

        // Eliminar clientes excepto Consumidor Final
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