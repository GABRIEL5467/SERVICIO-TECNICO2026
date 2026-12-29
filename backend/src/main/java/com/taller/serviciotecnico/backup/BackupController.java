package com.taller.serviciotecnico.backup;

import com.taller.serviciotecnico.backup.DatabaseBackupService;
import com.taller.serviciotecnico.backup.GoogleDriveBackupService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.File;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/backup")
@PreAuthorize("hasRole('ADMIN')")
public class BackupController {

	private final DatabaseBackupService databaseBackupService;
	private final GoogleDriveBackupService googleDriveBackupService;

	public BackupController(DatabaseBackupService databaseBackupService,
			GoogleDriveBackupService googleDriveBackupService) {
		this.databaseBackupService = databaseBackupService;
		this.googleDriveBackupService = googleDriveBackupService;
	}

	@PostMapping("/subir-drive")
	public ResponseEntity<?> subirDrive() {		try {
			File archivo = databaseBackupService.crearRespaldoManual();
			Map<String, Object> body = new LinkedHashMap<>();
			body.put("ok", true);
			body.put("archivo", archivo != null ? archivo.getName() : null);

			if (!databaseBackupService.isGdriveEnabled()) {
				body.put("driveFileId", null);
				body.put("mensaje", "Respaldo generado localmente (Google Drive estÃ¡ deshabilitado: app.backup.gdrive.enabled=false)");
				return ResponseEntity.ok(body);
			}

			if (googleDriveBackupService == null || !googleDriveBackupService.credencialesPresentes()) {
				body.put("driveFileId", null);
				body.put("mensaje", "Respaldo generado localmente (Faltan credenciales OAuth de Google Drive: ./config/gdrive-oauth-client.json o ./backend/config/gdrive-oauth-client.json)");
				return ResponseEntity.ok(body);
			}

			String driveFileId = googleDriveBackupService.subirArchivoSql(archivo);
			body.put("driveFileId", driveFileId);
			body.put("mensaje", "Respaldo subido correctamente a Google Drive");
			return ResponseEntity.ok(body);
		} catch (Exception e) {
			Map<String, Object> body = new LinkedHashMap<>();
			body.put("ok", false);
			body.put("mensaje", "No se pudo generar/subir el respaldo: " + e.getMessage());
			return ResponseEntity.internalServerError().body(body);
		}
	}

	@PostMapping("/autorizar-drive")
	public ResponseEntity<?> autorizarDrive() {
		try {
			String resultado = googleDriveBackupService.autorizarDrive();
			String authorizationUrl = null;
			if (resultado != null && resultado.startsWith("URL de autorización: ")) {
				int pipeIdx = resultado.indexOf(" | Tokens guardados en: ");
				if (pipeIdx > 0) {
					authorizationUrl = resultado.substring("URL de autorización: ".length(), pipeIdx);
				}
			}
			Map<String, Object> body = new LinkedHashMap<>();
			body.put("ok", true);
			body.put("mensaje", resultado);
			body.put("authorizationUrl", authorizationUrl);
			return ResponseEntity.ok(body);
		} catch (Exception e) {
			Map<String, Object> body = new LinkedHashMap<>();
			body.put("ok", false);
			body.put("mensaje", "No se pudo autorizar Google Drive: " + e.getMessage());
			return ResponseEntity.internalServerError().body(body);
		}
	}

	@PostMapping("/cancelar-autorizacion")
	public ResponseEntity<?> cancelarAutorizacion() {
		boolean cancelado = googleDriveBackupService != null && googleDriveBackupService.cancelarAutorizacion();
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("ok", true);
		body.put("cancelado", cancelado);
		body.put("mensaje", cancelado
			? "Autorización anterior cancelada y puerto 8889 liberado. Puedes volver a intentar."
			: "No había una autorización en curso.");
		return ResponseEntity.ok(body);
	}

	@GetMapping("/estado-drive")
	public ResponseEntity<?> estadoDrive() {
		boolean enabled = databaseBackupService != null && databaseBackupService.isGdriveEnabled();
		boolean credenciales = googleDriveBackupService != null && googleDriveBackupService.credencialesPresentes();
		boolean tokens = googleDriveBackupService != null && googleDriveBackupService.tokensGuardados();
		boolean enCurso = googleDriveBackupService != null && googleDriveBackupService.estaAutorizando();
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("enabled", enabled);
		body.put("credencialesPresentes", credenciales);
		body.put("tokensGuardados", tokens);
		body.put("autorizacionEnCurso", enCurso);
		return ResponseEntity.ok(body);
	}
}
