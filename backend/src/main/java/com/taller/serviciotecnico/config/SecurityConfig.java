package com.taller.serviciotecnico.config;

import com.taller.serviciotecnico.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

	private final JwtAuthFilter jwtAuthFilter;
	private final UserDetailsService userDetailsService;

	@Value("#{'${cors.allowed.origins:http://localhost,http://localhost:3001,http://localhost:5173}'.split(',')}")
	private List<String> allowedOrigins;

	public SecurityConfig(JwtAuthFilter jwtAuthFilter, UserDetailsService userDetailsService) {
		this.jwtAuthFilter = jwtAuthFilter;
		this.userDetailsService = userDetailsService;
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	public AuthenticationManager authenticationManager(PasswordEncoder passwordEncoder) {
		DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
		authProvider.setUserDetailsService(userDetailsService);
		authProvider.setPasswordEncoder(passwordEncoder);
		return new ProviderManager(authProvider);
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
				.cors(cors -> cors.configurationSource(corsConfigurationSource()))
				.csrf(csrf -> csrf.disable())
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
						.requestMatchers("/api/auth/**").permitAll()
						.requestMatchers("/api/webhook/whatsapp").permitAll()
						.requestMatchers("/api/ordenes/**/pdf").permitAll()
						.requestMatchers("/api/proformas/**/pdf").permitAll()
						.requestMatchers("/api/cartera/corte-caja/pdf").hasAnyRole("ADMIN", "ADMINISTRADOR", "RECEPCION")
						.requestMatchers("/api/notas-credito/**/pdf").hasAnyRole("ADMIN", "ADMINISTRADOR", "RECEPCION", "CONTADOR")
						.requestMatchers(HttpMethod.POST, "/api/cartera/corte-caja").hasAnyRole("ADMIN", "ADMINISTRADOR", "RECEPCION")
						.requestMatchers("/api/publico/consulta-orden").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/publico/consulta-orden/aprobar-proforma").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/ordenes").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.requestMatchers(HttpMethod.GET, "/api/ordenes/{id}").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.requestMatchers(HttpMethod.POST, "/api/ordenes").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.PUT, "/api/ordenes/{id}/estado").hasAnyRole("ADMIN", "TECNICO")
						.requestMatchers(HttpMethod.GET, "/api/repuestos").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.requestMatchers(HttpMethod.POST, "/api/repuestos").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.PUT, "/api/repuestos/{id}").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.GET, "/api/proformas").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.requestMatchers(HttpMethod.POST, "/api/proformas").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.PUT, "/api/proformas/{id}/aprobar").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.PUT, "/api/proformas/{id}/rechazar").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers(HttpMethod.DELETE, "/api/proformas/{id}").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers("/api/usuarios/**").hasRole("ADMIN")
						.requestMatchers("/api/reportes/**").hasAnyRole("ADMIN", "RECEPCION")
						.requestMatchers("/api/dashboard/stats").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.requestMatchers(HttpMethod.DELETE, "/api/inventario/facturas-compra/*").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/ia/**").hasAnyRole("ADMIN", "RECEPCION", "TECNICO")
						.anyRequest().authenticated()
				)
				.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

		return http.build();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOriginPatterns(List.of("http://localhost", "http://localhost:*", "http://localhost:3001", "http://localhost:5173"));
		configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(Arrays.asList("*"));
		configuration.setAllowCredentials(true);
		configuration.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}
}
