package com.taller.serviciotecnico.util;

public final class IdentificacionEcuadorValidator {
    private IdentificacionEcuadorValidator() {}

    public static boolean esValida(String tipo, String numero) {
        if (numero == null) return false;
        String n = numero.trim();
        String t = (tipo == null ? "" : tipo.trim()).toUpperCase();
        // Normalizar códigos SRI a nombres internos
        if ("07".equals(t) || "CF".equals(t)) return n.equals("9999999999999");
        if ("05".equals(t) || "CEDULA".equals(t)) return validarCedula(n);
        if ("04".equals(t) || "RUC".equals(t)) return validarRuc(n);
        if ("PASAPORTE".equals(t)) return n.length() >= 3 && n.length() <= 20;
        return false;
    }

    private static boolean validarCedula(String n) {
        if (!n.matches("\\d{10}")) return false;
        int provincia = Integer.parseInt(n.substring(0, 2));
        if (provincia < 1 || provincia > 24) return false;
        int[] coef = {2,1,2,1,2,1,2,1,2};
        int suma = 0;
        for (int i = 0; i < 9; i++) {
            int d = Character.getNumericValue(n.charAt(i)) * coef[i];
            if (d > 9) d -= 9;
            suma += d;
        }
        int verificador = (10 - (suma % 10)) % 10;
        return verificador == Character.getNumericValue(n.charAt(9));
    }

    private static boolean validarRuc(String n) {
        if (!n.matches("\\d{13}")) return false;
        if (!n.endsWith("001")) return false;
        return validarCedula(n.substring(0, 10));
    }
}
