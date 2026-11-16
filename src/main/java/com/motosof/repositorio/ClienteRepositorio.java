package com.motosof.repositorio;

import com.motosof.modelo.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repositorio de clientes.
 * Al heredar de JpaRepository, Spring Data JPA genera automáticamente
 * los métodos del CRUD: save, findAll, findById y deleteById.
 *
 * @author Christian Peña - Aprendiz SENA
 * @version 1.0
 */
@Repository
public interface ClienteRepositorio extends JpaRepository<Cliente, Integer> {
}
