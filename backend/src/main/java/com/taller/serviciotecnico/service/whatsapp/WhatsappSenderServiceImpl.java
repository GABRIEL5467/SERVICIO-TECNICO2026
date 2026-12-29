package com.taller.serviciotecnico.service.whatsapp;

import jakarta.annotation.PostConstruct;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class WhatsappSenderServiceImpl implements WhatsappSenderService {

	private RestClient restClient;

	@Value("${whatsapp.api.url:}")
	private String apiUrl;

	@Value("${whatsapp.api.token:}")
	private String apiToken;

	@Value("${whatsapp.provider:evolution}")
	private String provider;

	@PostConstruct
	public void init() {
		this.restClient = RestClient.builder()
				.baseUrl(apiUrl != null && !apiUrl.isBlank() ? apiUrl : "")
				.build();
	}

	@Override
	public void enviarMensaje(String telefono, String texto) {
		if (apiUrl == null || apiUrl.isBlank()) {
			System.err.println("[WhatsappSender] whatsapp.api.url no configurada; mensaje no enviado: " + texto);
			return;
		}

		String destino = normalizarTelefono(telefono);
		Map<String, Object> body = construirCuerpo(destino, texto);

		try {
			RestClient.RequestBodySpec spec = restClient.post()
					.uri("/messages")
					.body(body);
			if (apiToken != null && !apiToken.isBlank()) {
				spec = spec.header("Authorization", "Bearer " + apiToken)
						.header("apikey", apiToken);
			}
			spec.retrieve()
					.body(String.class);
		} catch (Exception e) {
			throw new RuntimeException("Error enviando mensaje de WhatsApp: " + e.getMessage(), e);
		}
	}

	private Map<String, Object> construirCuerpo(String telefono, String texto) {
		if ("meta".equalsIgnoreCase(provider)) {
			return Map.of(
					"messaging_product", "whatsapp",
					"to", telefono,
					"type", "text",
					"text", Map.of("body", texto)
			);
		}
		// Evolution API (default)
		return Map.of(
				"number", telefono,
				"text", texto
		);
	}

	private String normalizarTelefono(String telefono) {
		if (telefono == null) {
			return "";
		}
		String digitos = telefono.replaceAll("[^0-9]", "");
		if (digitos.startsWith("0")) {
			digitos = "593" + digitos.substring(1);
		} else if (!digitos.startsWith("593") && digitos.length() == 10) {
			digitos = "593" + digitos;
		}
		return digitos;
	}
}
