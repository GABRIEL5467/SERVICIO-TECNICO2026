package com.taller.serviciotecnico.service.whatsapp;

public interface WhatsappSenderService {

	/**
	 * Envía un mensaje de texto por WhatsApp al número indicado.
	 *
	 * @param telefono número de destino (formato internacional con código de país,
	 *                 ej: 593991234567)
	 * @param texto    cuerpo del mensaje
	 */
	void enviarMensaje(String telefono, String texto);
}
