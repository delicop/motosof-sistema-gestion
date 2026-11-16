package com.motosof.controlador;

import com.motosof.modelo.Cliente;
import com.motosof.repositorio.ClienteRepositorio;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

/**
 * Controlador del módulo de clientes.
 * Recibe las peticiones del navegador y muestra las vistas de Thymeleaf.
 *
 * @author Christian Peña - Aprendiz SENA
 * @version 1.0
 */
@Controller
public class ClienteControlador {

    private final ClienteRepositorio clienteRepositorio;

    // Spring inyecta el repositorio automáticamente por el constructor
    public ClienteControlador(ClienteRepositorio clienteRepositorio) {
        this.clienteRepositorio = clienteRepositorio;
    }

    // Página de inicio: redirige al listado de clientes
    @GetMapping("/")
    public String inicio() {
        return "redirect:/clientes";
    }

    // READ: muestra la lista de todos los clientes
    @GetMapping("/clientes")
    public String listarClientes(Model model) {
        model.addAttribute("listaClientes", clienteRepositorio.findAll());
        return "clientes";
    }

    // Muestra el formulario vacío para registrar un cliente nuevo
    @GetMapping("/clientes/nuevo")
    public String mostrarFormularioNuevo(Model model) {
        model.addAttribute("cliente", new Cliente());
        return "formulario";
    }

    // Muestra el formulario con los datos de un cliente para editarlo
    @GetMapping("/clientes/editar/{idCliente}")
    public String mostrarFormularioEditar(@PathVariable Integer idCliente, Model model,
                                          RedirectAttributes redirectAttributes) {
        Cliente cliente = clienteRepositorio.findById(idCliente).orElse(null);

        if (cliente == null) {
            redirectAttributes.addFlashAttribute("error", "El cliente no existe.");
            return "redirect:/clientes";
        }

        model.addAttribute("cliente", cliente);
        return "formulario";
    }

    // CREATE y UPDATE: guarda el cliente (si trae id lo actualiza, si no lo crea)
    @PostMapping("/clientes/guardar")
    public String guardarCliente(@ModelAttribute Cliente cliente, Model model,
                                 RedirectAttributes redirectAttributes) {
        try {
            clienteRepositorio.save(cliente);
            redirectAttributes.addFlashAttribute("mensaje", "Cliente guardado correctamente.");
            return "redirect:/clientes";
        } catch (DataIntegrityViolationException e) {
            // El documento ya existe en la base de datos (columna única)
            model.addAttribute("error", "Ya existe un cliente con el documento " + cliente.getDocumento() + ".");
            return "formulario";
        }
    }

    // DELETE: elimina un cliente por su id
    @PostMapping("/clientes/eliminar/{idCliente}")
    public String eliminarCliente(@PathVariable Integer idCliente, RedirectAttributes redirectAttributes) {
        clienteRepositorio.deleteById(idCliente);
        redirectAttributes.addFlashAttribute("mensaje", "Cliente eliminado correctamente.");
        return "redirect:/clientes";
    }
}
