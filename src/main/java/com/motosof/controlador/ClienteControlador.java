package com.motosof.controlador;

import com.motosof.modelo.Cliente;
import com.motosof.repositorio.ClienteRepositorio;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

/**
 * Controlador del modulo de clientes de Motosof.
 *
 * @author Christian Peña - Aprendiz SENA
 */
@Controller
public class ClienteControlador {

    @Autowired
    private ClienteRepositorio clienteRepositorio;

    // Muestra la lista de clientes
    @GetMapping("/")
    public String listarClientes(Model model) {
        model.addAttribute("listaClientes", clienteRepositorio.findAll());
        return "clientes";
    }

    // Muestra el formulario para registrar un cliente nuevo
    @GetMapping("/nuevo")
    public String nuevoCliente(Model model) {
        model.addAttribute("cliente", new Cliente());
        return "formulario";
    }

    // Guarda el cliente en la base de datos (nuevo o editado)
    @PostMapping("/guardar")
    public String guardarCliente(@ModelAttribute Cliente cliente) {
        clienteRepositorio.save(cliente);
        return "redirect:/";
    }

    // Muestra el formulario con los datos del cliente para editarlo
    @GetMapping("/editar/{id}")
    public String editarCliente(@PathVariable Integer id, Model model) {
        model.addAttribute("cliente", clienteRepositorio.findById(id).get());
        return "formulario";
    }

    // Elimina el cliente de la base de datos
    @GetMapping("/eliminar/{id}")
    public String eliminarCliente(@PathVariable Integer id) {
        clienteRepositorio.deleteById(id);
        return "redirect:/";
    }
}
