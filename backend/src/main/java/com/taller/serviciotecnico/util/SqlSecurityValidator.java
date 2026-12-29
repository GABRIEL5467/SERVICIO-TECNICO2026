package com.taller.serviciotecnico.util;

import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class SqlSecurityValidator {

	private static final Set<String> PALABRAS_PELIGROSAS = Set.of(
			"INSERT", "UPDATE", "DELETE", "DROP", "ALTER", "TRUNCATE",
			"GRANT", "REVOKE", "EXEC", "EXECUTE", "CREATE", "REPLACE",
			"MERGE", "CALL", "LOAD", "OUTFILE", "INFILE"
	);

	public boolean esSeguro(String sql) {
		if (sql == null || sql.isBlank()) {
			return false;
		}
		String limpio = sql.trim();
		// Debe empezar obligatoriamente por SELECT
		if (!limpio.toUpperCase().startsWith("SELECT")) {
			return false;
		}
		// No se permiten multiples sentencias (punto y coma)
		if (limpio.contains(";")) {
			return false;
		}
		// Tokenizar por espacios y verificar palabras peligrosas
		String[] tokens = limpio.toUpperCase().split("[^A-Z_]+");
		for (String token : tokens) {
			if (PALABRAS_PELIGROSAS.contains(token)) {
				return false;
			}
		}
		return true;
	}
}