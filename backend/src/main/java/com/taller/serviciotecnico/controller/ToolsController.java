package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.service.ToolsService;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/tools")
@PreAuthorize("hasRole('ADMIN')")
public class ToolsController {

	private final ToolsService toolsService;

	public ToolsController(ToolsService toolsService) {
		this.toolsService = toolsService;
	}

	@GetMapping("/backup")
	public ResponseEntity<ByteArrayResource> respaldarBaseDeDatos() throws Exception {
		byte[] sql = toolsService.crearBackup();
		String nombreArchivo = toolsService.generarNombreArchivoBackup();

		ByteArrayResource resource = new ByteArrayResource(sql);

		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType("application/sql"))
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + nombreArchivo + "\"")
				.contentLength(sql.length)
				.body(resource);
	}

	@PostMapping("/restore")
	public ResponseEntity<?> restaurarBaseDeDatos(@RequestParam("archivo") MultipartFile archivo) throws Exception {
		toolsService.restaurarBackup(archivo);
		return ResponseEntity.ok().body("{\"message\": \"Base de datos restaurada correctamente\"}");
	}
}
