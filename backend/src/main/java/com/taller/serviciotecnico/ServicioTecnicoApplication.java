package com.taller.serviciotecnico;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ServicioTecnicoApplication {

	public static void main(String[] args) {
		SpringApplication.run(ServicioTecnicoApplication.class, args);
	}

}
