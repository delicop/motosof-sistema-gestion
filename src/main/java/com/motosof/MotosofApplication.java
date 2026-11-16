package com.motosof;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Clase principal del sistema Motosof.
 * Desde aquí se inicia la aplicación web con el framework Spring Boot.
 *
 * @author Christian Peña - Aprendiz SENA
 * @version 1.0
 */
@SpringBootApplication
public class MotosofApplication {

    /**
     * Método principal que arranca el servidor de la aplicación.
     *
     * @param args argumentos de línea de comandos
     */
    public static void main(String[] args) {
        SpringApplication.run(MotosofApplication.class, args);
    }
}
