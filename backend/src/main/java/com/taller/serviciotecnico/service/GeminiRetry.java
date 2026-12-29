package com.taller.serviciotecnico.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Component
public class GeminiRetry {

	@Value("${gemini.retry.max-attempts:5}")
	private int maxAttempts;

	@Value("${gemini.retry.base-backoff-ms:2000}")
	private long baseBackoffMs;

	public String postWithRetry(RestClient restClient, Object body) {
		Exception last = null;
		for (int attempt = 1; attempt <= maxAttempts; attempt++) {
			try {
				return restClient.post().body(body).retrieve().body(String.class);
			} catch (Exception e) {
				last = e;
				if (attempt >= maxAttempts) break;
				if (!isRetryable(e)) throw e;
				try {
					Thread.sleep(baseBackoffMs * attempt * attempt);
				} catch (InterruptedException ie) {
					Thread.currentThread().interrupt();
					throw new RuntimeException("Interrumpido durante reintento Gemini", ie);
				}
			}
		}
		throw new RuntimeException("Gemini no disponible despues de " + maxAttempts + " intentos: "
				+ (last != null ? last.getMessage() : "desconocido"), last);
	}

	private boolean isRetryable(Exception e) {
		if (e instanceof RestClientResponseException rce) {
			int code = rce.getStatusCode().value();
			return code == 429 || code >= 500;
		}
		return true;
	}
}
