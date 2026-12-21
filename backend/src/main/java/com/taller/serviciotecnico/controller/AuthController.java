package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.LoginRequest;
import com.taller.serviciotecnico.dto.LoginResponse;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import com.taller.serviciotecnico.security.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthenticationManager authenticationManager;
	private final UsuarioRepository usuarioRepository;
	private final JwtService jwtService;
	private final PasswordEncoder passwordEncoder;

	public AuthController(AuthenticationManager authenticationManager,
						  UsuarioRepository usuarioRepository,
						  JwtService jwtService,
						  PasswordEncoder passwordEncoder) {
		this.authenticationManager = authenticationManager;
		this.usuarioRepository = usuarioRepository;
		this.jwtService = jwtService;
		this.passwordEncoder = passwordEncoder;
	}

	@PostMapping("/login")
	public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
		authenticationManager.authenticate(
				new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword())
		);

		UserDetails userDetails = (UserDetails) usuarioRepository.findByEmail(loginRequest.getEmail())
				.orElseThrow(() -> new RuntimeException("Usuario no encontrado"));

		String token = jwtService.generateToken(userDetails);
		Usuario usuario = (Usuario) userDetails;

		LoginResponse response = new LoginResponse(token, usuario.getEmail(), usuario.getRol().name(), usuario.getNombre());
		return ResponseEntity.ok(response);
	}

	@PostMapping("/register")
	public ResponseEntity<?> register(@RequestBody LoginRequest loginRequest) {
		if (usuarioRepository.existsByEmail(loginRequest.getEmail())) {
			return ResponseEntity.badRequest().body(Map.of("message", "El email ya esta registrado"));
		}

		Usuario usuario = new Usuario();
		usuario.setNombre(loginRequest.getEmail());
		usuario.setEmail(loginRequest.getEmail());
		usuario.setPassword(passwordEncoder.encode(loginRequest.getPassword()));
		usuario.setRol(com.taller.serviciotecnico.model.Rol.ROLE_RECEPCION);

		usuarioRepository.save(usuario);

		return ResponseEntity.ok(Map.of("message", "Usuario registrado exitosamente"));
	}
}
