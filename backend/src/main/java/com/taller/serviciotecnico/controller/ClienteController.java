package com.taller.serviciotecnico.controller;

import com.taller.serviciotecnico.dto.ClienteHistorial360Dto;
import com.taller.serviciotecnico.model.Cliente;
import com.taller.serviciotecnico.model.Factura;
import com.taller.serviciotecnico.model.OrdenServicio;
import com.taller.serviciotecnico.repository.ClienteRepository;
import com.taller.serviciotecnico.repository.FacturaRepository;
import com.taller.serviciotecnico.repository.OrdenServicioRepository;
import com.taller.serviciotecnico.util.IdentificacionEcuadorValidator;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteRepository clienteRepository;
    private final OrdenServicioRepository ordenServicioRepository;
    private final FacturaRepository facturaRepository;

    public ClienteController(ClienteRepository clienteRepository, OrdenServicioRepository ordenServicioRepository, FacturaRepository facturaRepository) {
        this.clienteRepository = clienteRepository;
        this.ordenServicioRepository = ordenServicioRepository;
        this.facturaRepository = facturaRepository;
    }

    @GetMapping
    public ResponseEntity<List<Cliente>> listar(@RequestParam(required = false) String q) {
        List<Cliente> all = clienteRepository.findAll();
        if (q != null && !q.isBlank()) {
            String lower = q.toLowerCase();
            all = all.stream().filter(c ->
                    (c.getNombre() != null && c.getNombre().toLowerCase().contains(lower)) ||
                    (c.getNumeroIdentificacion() != null && c.getNumeroIdentificacion().toLowerCase().contains(lower)) ||
                    (c.getTelefono() != null && c.getTelefono().toLowerCase().contains(lower))
            ).collect(Collectors.toList());
        }
        return ResponseEntity.ok(all);
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody Cliente cliente) {
        if (!IdentificacionEcuadorValidator.esValida(cliente.getTipoIdentificacion(), cliente.getNumeroIdentificacion())) {
            return ResponseEntity.badRequest().body("Identificación inválida");
        }
        if (clienteRepository.findByNumeroIdentificacion(cliente.getNumeroIdentificacion()).isPresent()) {
            return ResponseEntity.badRequest().body("Identificación duplicada");
        }
        return ResponseEntity.ok(clienteRepository.save(cliente));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Long id, @RequestBody Cliente cliente) {
        if (!clienteRepository.existsById(id)) return ResponseEntity.notFound().build();
        if (!IdentificacionEcuadorValidator.esValida(cliente.getTipoIdentificacion(), cliente.getNumeroIdentificacion())) {
            return ResponseEntity.badRequest().body("Identificación inválida");
        }
        cliente.setId(id);
        return ResponseEntity.ok(clienteRepository.save(cliente));
    }

    @GetMapping("/{id}/historial-360")
    public ResponseEntity<ClienteHistorial360Dto> historial360(@PathVariable Long id) {
        Cliente c = clienteRepository.findById(id).orElse(null);
        if (c == null) return ResponseEntity.notFound().build();

        List<OrdenServicio> ordenes = ordenServicioRepository.findByClienteCedula(c.getNumeroIdentificacion());
        List<Factura> facturas = facturaRepository.findByClienteIdNotAnuladas(c.getId());

        List<ClienteHistorial360Dto.OrdenServicioDto> ordenesDto = ordenes.stream().map(o ->
                new ClienteHistorial360Dto.OrdenServicioDto(o.getId(), String.valueOf(o.getId()), o.getEquipoMarca() + " " + o.getEquipoModelo(), o.getDescripcion(), String.valueOf(o.getEstado()), o.getFechaCreacion())
        ).collect(Collectors.toList());

        List<ClienteHistorial360Dto.FacturaDto> facturasDto = facturas.stream().map(f ->
                new ClienteHistorial360Dto.FacturaDto(f.getId(), f.getNumeroFacturaCompleto(), f.getFechaEmision(), f.getTotalFactura(), f.getEstadoFactura())
        ).collect(Collectors.toList());

        BigDecimal totalGastado = facturasDto.stream().map(ClienteHistorial360Dto.FacturaDto::total).filter(t -> t != null).reduce(BigDecimal.ZERO, BigDecimal::add);

        return ResponseEntity.ok(new ClienteHistorial360Dto(
                c.getId(), c.getTipoIdentificacion(), c.getNumeroIdentificacion(), c.getNombre(), c.getTelefono(), c.getEmail(), c.getDireccion(),
                totalGastado, ordenesDto.size(), facturasDto.size(), ordenesDto, facturasDto, List.of()
        ));
    }
}
