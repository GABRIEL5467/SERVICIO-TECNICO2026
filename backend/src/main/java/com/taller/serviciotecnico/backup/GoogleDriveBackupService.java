package com.taller.serviciotecnico.backup;

import com.google.api.client.extensions.java6.auth.oauth2.AuthorizationCodeInstalledApp;
import com.google.api.client.auth.oauth2.Credential;
import com.google.api.client.extensions.jetty.auth.oauth2.LocalServerReceiver;
import com.google.api.client.googleapis.auth.oauth2.GoogleAuthorizationCodeFlow;
import com.google.api.client.googleapis.auth.oauth2.GoogleClientSecrets;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.FileContent;
import com.google.api.client.http.HttpTransport;
import com.google.api.client.json.jackson2.JacksonFactory;
import com.google.api.client.util.store.FileDataStoreFactory;
import com.google.api.services.drive.Drive;
import com.google.api.services.drive.DriveScopes;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.GeneralSecurityException;
import java.util.Collections;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class GoogleDriveBackupService {

	@Value("${app.backup.gdrive.enabled:false}")
	private boolean enabled;

	@Value("${app.backup.gdrive.oauth-client-path:./config/gdrive-oauth-client.json}")
	private String oauthClientPathConfigured;

	@Value("${app.backup.gdrive.tokens-dir:./config/gdrive-tokens}")
	private String tokensDirConfigured;

	@Value("${app.backup.gdrive.folder-id:}")
	private String folderId;

	private String resolvedOauthClientPath;
	private String resolvedTokensDir;
	private final AtomicBoolean autorizando = new AtomicBoolean(false);
	private volatile LocalServerReceiver authReceiver;
	private volatile Thread authThread;

	/**
	 * Sube un archivo .sql a la carpeta de Google Drive configurada usando OAuth 2.0
	 * (AuthorizationCodeInstalledApp). El primer acceso abre el navegador para autorizar
	 * y guarda el refresh_token en ./config/gdrive-tokens para usos posteriores.
	 * Devuelve el fileId generado o lanza RuntimeException con el mensaje real si falla.
	 */
	public String subirArchivoSql(File archivoSql) {
		if (!enabled) {
			throw new IllegalStateException("Google Drive estÃ¡ deshabilitado (app.backup.gdrive.enabled=false)");
		}
		if (archivoSql == null || !archivoSql.exists()) {
			throw new IllegalArgumentException("El archivo SQL no existe: " + (archivoSql != null ? archivoSql.getAbsolutePath() : "null"));
		}

		String oauthClientPath = resolverRutaOauthClient();
		if (oauthClientPath == null) {
			throw new IllegalStateException("No se encontrÃ³ el archivo de cliente OAuth de Google Drive. Buscado en ./config/gdrive-oauth-client.json y ./backend/config/gdrive-oauth-client.json");
		}

		String tokensDir = resolverRutaTokensDir();
		try {
			Drive drive = crearDrive(oauthClientPath, tokensDir);
			String carpeta = limpiarFolderId(folderId);

			com.google.api.services.drive.model.File metadata = new com.google.api.services.drive.model.File();
			metadata.setName(archivoSql.getName());
			metadata.setDescription("Respaldo automático de Soporte COMSOFT - " + archivoSql.getName());
			if (carpeta != null && !carpeta.isBlank()) {
				metadata.setParents(Collections.singletonList(carpeta));
			}

			FileContent content = new FileContent("application/sql", archivoSql);
			com.google.api.services.drive.model.File resultado = drive.files().create(metadata, content)
					.setFields("id, name, webViewLink")
					.execute();

			System.out.println("✅ Respaldo subido a Google Drive exitosamente: " + resultado.getName()
					+ " (ID: " + resultado.getId() + ")");
			return resultado.getId();
		} catch (Exception e) {
			String msg = "[GoogleDrive] Error subiendo respaldo: " + e.getMessage();
			System.err.println(msg);
			throw new RuntimeException(msg, e);
		}
	}

	/**
	 * Resuelve la ruta del archivo de cliente OAuth probando ./config/ y ./backend/config/.
	 */
	private String resolverRutaOauthClient() {
		if (resolvedOauthClientPath != null) {
			return resolvedOauthClientPath;
		}
		String[] candidatos = {
				oauthClientPathConfigured,
				"./config/gdrive-oauth-client.json",
				"./backend/config/gdrive-oauth-client.json",
				"config/gdrive-oauth-client.json",
				"backend/config/gdrive-oauth-client.json"
		};
		for (String c : candidatos) {
			try {
				if (c != null && Files.exists(Paths.get(c))) {
					resolvedOauthClientPath = c;
					return c;
				}
			} catch (Exception ignored) {
			}
		}
		return null;
	}

	/**
	 * Resuelve la ruta del directorio de tokens OAuth.
	 */
	private String resolverRutaTokensDir() {
		if (resolvedTokensDir != null) {
			return resolvedTokensDir;
		}
		String[] candidatos = {
				tokensDirConfigured,
				"./config/gdrive-tokens",
				"./backend/config/gdrive-tokens",
				"config/gdrive-tokens",
				"backend/config/gdrive-tokens"
		};
		for (String c : candidatos) {
			try {
				if (c != null) {
					Path p = Paths.get(c);
					if (!Files.exists(p)) {
						Files.createDirectories(p);
					}
					resolvedTokensDir = c;
					return c;
				}
			} catch (Exception ignored) {
			}
		}
		return "./config/gdrive-tokens";
	}

	/**
	 * Indica si el archivo de cliente OAuth ya estÃ¡ presente.
	 */
	public boolean credencialesPresentes() {
		try {
			return resolverRutaOauthClient() != null;
		} catch (Exception e) {
			return false;
		}
	}

	/**
	 * Indica si ya existen tokens OAuth guardados (refresh_token) para usar Drive automÃ¡ticamente.
	 */
	public boolean tokensGuardados() {
		try {
			String oauthClientPath = resolverRutaOauthClient();
			String tokensDir = resolverRutaTokensDir();
			if (oauthClientPath == null || tokensDir == null) return false;
			GoogleAuthorizationCodeFlow flow = crearFlow(oauthClientPath, tokensDir);
			Credential credential = flow.loadCredential("admin");
			return credential != null && credential.getRefreshToken() != null;
		} catch (Exception e) {
			return false;
		}
	}

	/**
	 * Ejecuta el flujo de autorizaciÃ³n OAuth 2.0 (AuthorizationCodeInstalledApp) una sola vez.
	 * Genera la URL de autorizaciÃ³n, abre el navegador en localhost:8889 para consentir el acceso
	 * y guarda el refresh_token en ./config/gdrive-tokens para que los respaldos siguientes sean 100% automÃ¡ticos.
	 * Devuelve la URL de autorizaciÃ³n y un mensaje de confirmaciÃ³n.
	 */
public String autorizarDrive() throws Exception {
		if (!autorizando.compareAndSet(false, true)) {
			throw new IllegalStateException("Ya hay una autorización en curso. Completa la ventana del navegador y espera unos segundos.");
		}
		try {
			String oauthClientPath = resolverRutaOauthClient();
			if (oauthClientPath == null) {
				throw new IllegalStateException("No se encontró el archivo de cliente OAuth de Google Drive. Buscado en ./config/gdrive-oauth-client.json y ./backend/config/gdrive-oauth-client.json");
			}
			String tokensDir = resolverRutaTokensDir();
			GoogleAuthorizationCodeFlow flow = crearFlow(oauthClientPath, tokensDir);

			try {
				Files.deleteIfExists(Paths.get(tokensDir, "StoredCredential"));
			} catch (Exception ignored) {
			}

			String authorizationUrl = flow.newAuthorizationUrl().setRedirectUri("http://localhost:8889/Callback").build();

			LocalServerReceiver receiver = new LocalServerReceiver.Builder().setPort(8889).build();
			this.authReceiver = receiver;

			Thread worker = new Thread(() -> {
				try {
					Credential credential = new AuthorizationCodeInstalledApp(flow, receiver).authorize("admin");
					if (credential != null && credential.getAccessToken() != null) {
						System.out.println("✅ Google Drive autorizado correctamente. Tokens guardados en: " + tokensDir);
					}
				} catch (Throwable e) {
					System.err.println("[GoogleDrive] Error autorizando: " + e.getMessage());
				} finally {
					try { receiver.stop(); } catch (Exception ignored) {}
					autorizando.set(false);
					this.authThread = null;
					this.authReceiver = null;
				}
			});
			this.authThread = worker;
			worker.setDaemon(true);
			worker.start();

			Thread watchdog = new Thread(() -> {
				try {
					worker.join(180000);
					if (worker.isAlive()) {
						try { receiver.stop(); } catch (Exception ignored) {}
					}
				} catch (InterruptedException e) {
					Thread.currentThread().interrupt();
				}
			});
			watchdog.setDaemon(true);
			watchdog.start();

			return "URL de autorización: " + authorizationUrl + " | Tokens guardados en: " + tokensDir;
		} catch (Exception e) {
			autorizando.set(false);
			this.authThread = null;
			this.authReceiver = null;
			throw e;
		}
	}

	public boolean estaAutorizando() {
		return autorizando.get() || (authThread != null && authThread.isAlive());
	}

	public boolean cancelarAutorizacion() {
		Thread thread = authThread;
		if (thread == null || !thread.isAlive()) {
			autorizando.set(false);
			authThread = null;
			authReceiver = null;
			return false;
		}
		try {
			if (authReceiver != null) authReceiver.stop();
		} catch (Exception ignored) {}
		try {
			thread.join(3000);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		}
		autorizando.set(false);
		authThread = null;
		authReceiver = null;
		return true;
	}

	private Drive crearDrive(String oauthClientPath, String tokensDir) throws GeneralSecurityException, IOException {
		GoogleAuthorizationCodeFlow flow = crearFlow(oauthClientPath, tokensDir);
		Credential credential = flow.loadCredential("admin");
		if (credential == null) {
			throw new IllegalStateException("No hay credenciales OAuth de Google Drive almacenadas. Ejecuta primero POST /api/admin/backup/autorizar-drive para autorizar la cuenta.");
		}
		return new Drive.Builder(GoogleNetHttpTransport.newTrustedTransport(), JacksonFactory.getDefaultInstance(), credential)
				.setApplicationName("Soporte COMSOFT - Respaldos")
				.build();
	}

	private GoogleAuthorizationCodeFlow crearFlow(String oauthClientPath, String tokensDir) throws GeneralSecurityException, IOException {
		InputStreamReader reader = new InputStreamReader(new FileInputStream(oauthClientPath));
		GoogleClientSecrets clientSecrets = GoogleClientSecrets.load(JacksonFactory.getDefaultInstance(), reader);

		FileDataStoreFactory dataStoreFactory = new FileDataStoreFactory(Paths.get(tokensDir).toFile());

		return new GoogleAuthorizationCodeFlow.Builder(
				GoogleNetHttpTransport.newTrustedTransport(), JacksonFactory.getDefaultInstance(), clientSecrets,
				Collections.singleton(DriveScopes.DRIVE_FILE))
				.setDataStoreFactory(dataStoreFactory)
				.setAccessType("offline")
				.build();
	}

	private String limpiarFolderId(String id) {
		if (id == null || id.isBlank()) {
			return null;
		}
		String limpio = id.trim();
		int idx = limpio.lastIndexOf('/');
		if (idx > 0 && idx < limpio.length() - 1) {
			String candidato = limpio.substring(idx + 1);
			if (candidato.matches("[A-Za-z0-9_-]{10,}")) {
				limpio = candidato;
			}
		}
		int q = limpio.indexOf('?');
		if (q > 0) {
			limpio = limpio.substring(0, q);
		}
		return limpio;
	}
}
