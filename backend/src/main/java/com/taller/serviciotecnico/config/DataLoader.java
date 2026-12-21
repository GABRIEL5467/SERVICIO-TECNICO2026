package com.taller.serviciotecnico.config;

import com.taller.serviciotecnico.model.Rol;
import com.taller.serviciotecnico.model.Usuario;
import com.taller.serviciotecnico.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataLoader {

	@Bean
	CommandLineRunner loadData(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
		return args -> {
			seed(usuarioRepository, passwordEncoder, "Administrador", "admin@taller.local", "admin123", Rol.ROLE_ADMIN);
			seed(usuarioRepository, passwordEncoder, "Recepcion", "recepcion@taller.local", "admin123", Rol.ROLE_RECEPCION);
			seed(usuarioRepository, passwordEncoder, "Tecnico", "tecnico@taller.local", "admin123", Rol.ROLE_TECNICO);
		};
	}

	private void seed(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
			String nombre, String email, String password, Rol rol) {
		if (!usuarioRepository.existsByEmail(email)) {
			Usuario usuario = new Usuario(nombre, email, passwordEncoder.encode(password), rol);
			usuarioRepository.save(usuario);
		}
	}
}
