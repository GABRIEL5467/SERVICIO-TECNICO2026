package com.taller.serviciotecnico.service;

import com.taller.serviciotecnico.dto.UsuarioRequest;
import com.taller.serviciotecnico.dto.UsuarioResponse;
import com.taller.serviciotecnico.model.Rol;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class UsuarioService {

	private final UsuarioRepository usuarioRepository;
	private final PasswordEncoder passwordEncoder;

	public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
		this.usuarioRepository = usuarioRepository;
		this.passwordEncoder = passwordEncoder;
	}

	public List<UsuarioResponse> listarTodos() {
		return usuarioRepository.findAll().stream()
				.map(this::toResponse)
				.collect(Collectors.toList());
	}

	public UsuarioResponse buscarPorId(Long id) {
		Usuario usuario = usuarioRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));
		return toResponse(usuario);
	}

	@Transactional
	public UsuarioResponse crear(UsuarioRequest request) {
		if (usuarioRepository.existsByEmail(request.getEmail())) {
			throw new IllegalArgumentException("El email ya esta registrado");
		}

		Rol rol = parseRol(request.getRol());

		Usuario usuario = new Usuario();
		usuario.setNombre(request.getNombre());
		usuario.setEmail(request.getEmail());
		usuario.setPassword(passwordEncoder.encode(request.getPassword()));
		usuario.setRol(rol);
		usuario.setActivo(request.getActivo() != null ? request.getActivo() : true);

		usuario = usuarioRepository.save(usuario);
		return toResponse(usuario);
	}

	@Transactional
	public UsuarioResponse actualizar(Long id, UsuarioRequest request) {
		Usuario usuario = usuarioRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

		if (!usuario.getEmail().equals(request.getEmail()) && usuarioRepository.existsByEmail(request.getEmail())) {
			throw new IllegalArgumentException("El email ya esta registrado");
		}

		usuario.setNombre(request.getNombre());
		usuario.setEmail(request.getEmail());
		if (request.getPassword() != null && !request.getPassword().isEmpty()) {
			usuario.setPassword(passwordEncoder.encode(request.getPassword()));
		}
		usuario.setRol(parseRol(request.getRol()));
		usuario.setActivo(request.getActivo() != null ? request.getActivo() : usuario.getActivo());

		usuario = usuarioRepository.save(usuario);
		return toResponse(usuario);
	}

	@Transactional
	public void eliminar(Long id) {
		if (!usuarioRepository.existsById(id)) {
			throw new IllegalArgumentException("Usuario no encontrado");
		}
		usuarioRepository.deleteById(id);
	}

	@Transactional
	public void cambiarEstado(Long id, Boolean activo) {
		Usuario usuario = usuarioRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));
		usuario.setActivo(activo);
		usuarioRepository.save(usuario);
	}

	private UsuarioResponse toResponse(Usuario usuario) {
		return new UsuarioResponse(
				usuario.getId(),
				usuario.getNombre(),
				usuario.getEmail(),
				usuario.getRol().name(),
				usuario.getActivo()
		);
	}

	private Rol parseRol(String rolStr) {
		if (rolStr == null) {
			return Rol.ROLE_RECEPCION;
		}
		try {
			return Rol.valueOf(rolStr);
		} catch (IllegalArgumentException e) {
			return Rol.ROLE_RECEPCION;
		}
	}
}
