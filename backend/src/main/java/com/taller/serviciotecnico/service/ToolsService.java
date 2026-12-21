package com.taller.serviciotecnico.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class ToolsService {

	private static final String CONTAINER_NAME = "servicio_tecnico_mysql";
	private static final String DB_USER = "servicio_tecnico";
	private static final String DB_PASSWORD = "servicio_tecnico";
	private static final String DB_NAME = "servicio_tecnico";
	private static final Path TEMP_DIR = Paths.get(System.getProperty("java.io.tmpdir"));

	public byte[] crearBackup() throws Exception {
		ProcessBuilder pb = new ProcessBuilder(
				"docker", "exec", CONTAINER_NAME,
				"mysqldump",
				"-u", DB_USER,
				"-p" + DB_PASSWORD,
				"--single-transaction",
				"--routines",
				"--triggers",
				DB_NAME
		);
		pb.redirectErrorStream(true);

		Process process = pb.start();
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		copy(process.getInputStream(), output);

		int exitCode = process.waitFor();
		if (exitCode != 0) {
			throw new RuntimeException("mysqldump fallo con codigo de salida: " + exitCode + ". Salida: " + output.toString("UTF-8"));
		}

		return output.toByteArray();
	}

	public void restaurarBackup(MultipartFile archivo) throws Exception {
		if (archivo == null || archivo.isEmpty()) {
			throw new IllegalArgumentException("No se recibio archivo para restaurar");
		}

		String nombreArchivo = "restore_" + System.currentTimeMillis() + ".sql";
		Path tempFile = TEMP_DIR.resolve(nombreArchivo);

		try {
			archivo.transferTo(tempFile.toFile());

			ProcessBuilder cp = new ProcessBuilder(
					"docker", "cp", tempFile.toString(), CONTAINER_NAME + ":/tmp/" + nombreArchivo
			);
			Process cpProcess = cp.start();
			int cpExit = cpProcess.waitFor();
			if (cpExit != 0) {
				throw new RuntimeException("No se pudo copiar el archivo al contenedor MySQL");
			}

			ProcessBuilder pb = new ProcessBuilder(
					"docker", "exec", CONTAINER_NAME,
					"sh", "-c",
					"mysql -u " + DB_USER + " -p" + DB_PASSWORD + " " + DB_NAME + " < /tmp/" + nombreArchivo
			);
			pb.redirectErrorStream(true);
			Process process = pb.start();
			ByteArrayOutputStream output = new ByteArrayOutputStream();
			copy(process.getInputStream(), output);

			int exitCode = process.waitFor();
			if (exitCode != 0) {
				throw new RuntimeException("mysql restore fallo con codigo de salida: " + exitCode + ". Salida: " + output.toString("UTF-8"));
			}
		} finally {
			try {
				Files.deleteIfExists(tempFile);
			} catch (Exception ignored) {
			}
			try {
				ProcessBuilder cleanup = new ProcessBuilder(
						"docker", "exec", CONTAINER_NAME,
						"rm", "-f", "/tmp/" + nombreArchivo
				);
				cleanup.start();
			} catch (Exception ignored) {
			}
		}
	}

	private void copy(InputStream source, OutputStream target) throws IOException {
		byte[] buffer = new byte[8192];
		int leido;
		while ((leido = source.read(buffer)) != -1) {
			target.write(buffer, 0, leido);
		}
	}

	public String generarNombreArchivoBackup() {
		String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
		return "respaldo_" + DB_NAME + "_" + timestamp + ".sql";
	}
}
