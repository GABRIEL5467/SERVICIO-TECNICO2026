package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.UsuarioRequest;
import com.taller.serviciotecnico.dto.UsuarioResponse;
import com.taller.serviciotecnico.service.UsuarioService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

	private final UsuarioService usuarioService;

	public UsuarioController(UsuarioService usuarioService) {
		this.usuarioService = usuarioService;
	}

	@GetMapping
	public ResponseEntity<List<UsuarioResponse>> listar(@AuthenticationPrincipal UserDetails userDetails) {
		List<UsuarioResponse> usuarios = usuarioService.listarTodos();
		return ResponseEntity.ok(usuarios);
	}

	@GetMapping("/{id}")
	public ResponseEntity<UsuarioResponse> buscar(@PathVariable Long id) {
		UsuarioResponse usuario = usuarioService.buscarPorId(id);
		return ResponseEntity.ok(usuario);
	}

	@PostMapping
	public ResponseEntity<UsuarioResponse> crear(@RequestBody UsuarioRequest request) {
		UsuarioResponse usuario = usuarioService.crear(request);
		return ResponseEntity.ok(usuario);
	}

	@PutMapping("/{id}")
	public ResponseEntity<UsuarioResponse> actualizar(@PathVariable Long id, @RequestBody UsuarioRequest request) {
		UsuarioResponse usuario = usuarioService.actualizar(id, request);
		return ResponseEntity.ok(usuario);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> eliminar(@PathVariable Long id) {
		usuarioService.eliminar(id);
		return ResponseEntity.noContent().build();
	}

	@PatchMapping("/{id}/estado")
	public ResponseEntity<Void> cambiarEstado(@PathVariable Long id, @RequestParam Boolean activo) {
		usuarioService.cambiarEstado(id, activo);
		return ResponseEntity.ok().build();
	}
}
