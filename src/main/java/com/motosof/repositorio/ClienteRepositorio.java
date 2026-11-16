package com.motosof.repositorio;

import com.motosof.modelo.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Repositorio de clientes.
 * JpaRepository ya trae los metodos para guardar, listar, buscar y eliminar.
 *
 * @author Christian Peña - Aprendiz SENA
 */
public interface ClienteRepositorio extends JpaRepository<Cliente, Integer> {
}
