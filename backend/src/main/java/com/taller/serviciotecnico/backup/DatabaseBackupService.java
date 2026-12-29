package com.taller.serviciotecnico.backup;

import com.taller.serviciotecnico.service.ToolsService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.stream.Stream;

@Service
public class DatabaseBackupService {

	@Value("${app.backup.directorio:./backups-comsoft}")
	private String directorio;

	@Value("${app.backup.retencion-dias:30}")
	private int retencionDias;

	@Value("${app.backup.gdrive.enabled:false}")
	private boolean gdriveEnabled;

	private final ToolsService toolsService;
	private final GoogleDriveBackupService googleDriveBackupService;

	public DatabaseBackupService(ToolsService toolsService,
			GoogleDriveBackupService googleDriveBackupService) {
		this.toolsService = toolsService;
		this.googleDriveBackupService = googleDriveBackupService;
	}

	public boolean isGdriveEnabled() {
		return gdriveEnabled;
	}

	/**
	 * Tarea automÃ¡tica diaria a las 7:00 PM (America/Guayaquil).
	 * Genera el respaldo .sql, lo guarda localmente y, si estÃ¡ habilitado, lo sube a Google Drive.
	 */
	@Scheduled(cron = "0 0 19 * * *", zone = "America/Guayaquil")
	public void respaldoDiarioProgramado() {
		try {
			File archivo = crearRespaldoManual();
			if (archivo != null && gdriveEnabled && googleDriveBackupService != null) {
				googleDriveBackupService.subirArchivoSql(archivo);
			}
			aplicarRetencion();
			System.out.println("[Backup] Respaldo diario programado completado.");
		} catch (Exception e) {
			System.err.println("[Backup] Error en respaldo diario programado: " + e.getMessage());
		}
	}

	/**
	 * Crea un respaldo .sql fresco y lo guarda en el directorio local.
	 * NO sube a Drive (el caller decide si subir).
	 * Retorna el archivo generado.
	 */
	public File crearRespaldoManual() throws Exception {
		return generarYGuardarBackup();
	}

	private File generarYGuardarBackup() throws Exception {
		byte[] sql = toolsService.crearBackup();
		String nombreArchivo = toolsService.generarNombreArchivoBackup();
		Path dir = Paths.get(directorio);
		if (!Files.exists(dir)) {
			Files.createDirectories(dir);
		}
		Path archivoPath = dir.resolve(nombreArchivo);
		try (FileOutputStream fos = new FileOutputStream(archivoPath.toFile())) {
			fos.write(sql);
		}
		System.out.println("[Backup] Respaldo guardado localmente: " + archivoPath.toAbsolutePath());
		return archivoPath.toFile();
	}

	private void aplicarRetencion() throws IOException {
		Path dir = Paths.get(directorio);
		if (!Files.exists(dir)) {
			return;
		}
		long corte = System.currentTimeMillis() - (long) retencionDias * 24 * 60 * 60 * 1000;
		try (Stream<Path> archivos = Files.list(dir)) {
			archivos
					.filter(p -> p.toString().endsWith(".sql"))
					.filter(p -> p.toFile().lastModified() < corte)
					.forEach(p -> {
						try {
							Files.deleteIfExists(p);
							System.out.println("[Backup] RetenciÃ³n: eliminado respaldo antiguo " + p.getFileName());
						} catch (IOException ignored) {
						}
					});
		}
	}

	private void copy(InputStream source, java.io.ByteArrayOutputStream target) throws IOException {
		byte[] buffer = new byte[8192];
		int leido;
		while ((leido = source.read(buffer)) != -1) {
			target.write(buffer, 0, leido);
		}
	}
}
