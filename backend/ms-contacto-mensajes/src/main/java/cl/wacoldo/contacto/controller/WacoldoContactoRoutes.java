package cl.wacoldo.contacto.controller;

import cl.wacoldo.contacto.model.EventoTicketWacoldo;
import cl.wacoldo.contacto.model.MensajeWacoldo;
import cl.wacoldo.contacto.repository.MensajeWacoldoRepo;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.RouterFunctions;
import org.springframework.web.servlet.function.ServerResponse;

@Configuration
public class WacoldoContactoRoutes implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Bean
    public CommandLineRunner wacoldoTicketsMockSeeder(MensajeWacoldoRepo repo) {
        return args -> {
            if (repo.count() == 0) {
                repo.saveAll(construirSemillaMock());
            }
        };
    }

    @Bean
    public RouterFunction<ServerResponse> wacoldoContactoEndpoints(MensajeWacoldoRepo repo) {
        String base = "/api/v1/contacto/mensajes";
        Sort porFechaDesc = Sort.by(Sort.Direction.DESC, "fecha");

        return RouterFunctions.route()
                .GET(base, req -> ServerResponse.ok().body(repo.findAll(porFechaDesc)))
                .POST(base + "/reset-mock", req -> {
                    repo.deleteAll();
                    List<MensajeWacoldo> restaurados = repo.saveAll(construirSemillaMock());
                    return ServerResponse.ok().body(restaurados);
                })
                .POST(base, req -> {
                    MensajeWacoldo in = normalizarTicket(req.body(MensajeWacoldo.class), null);
                    MensajeWacoldo saved = repo.save(in);
                    return ServerResponse.created(URI.create(base + "/" + saved.id)).body(saved);
                })
                .PUT(base + "/{id}", req -> {
                    String id = req.pathVariable("id").trim();
                    MensajeWacoldo in = normalizarTicket(req.body(MensajeWacoldo.class), id);
                    return ServerResponse.ok().body(repo.save(in));
                })
                .build();
    }

    private static MensajeWacoldo normalizarTicket(MensajeWacoldo in, String pathId) {
        String now = Instant.now().toString();
        if (pathId != null && !pathId.isBlank()) {
            in.id = pathId;
        } else if (in.id == null || in.id.isBlank()) {
            in.id = "TCK-" + (1000 + (System.currentTimeMillis() % 9000));
        }
        in.nombre = in.nombre != null ? in.nombre.trim() : "";
        in.correo = in.correo != null ? in.correo.trim().toLowerCase() : "";
        in.asunto = (in.asunto != null && !in.asunto.isBlank()) ? in.asunto.trim() : "Solicitud de contacto web";
        String texto = (in.comentario != null && !in.comentario.isBlank())
                ? in.comentario.trim()
                : (in.contenido != null ? in.contenido.trim() : "");
        in.comentario = texto;
        in.contenido = texto;
        if (in.fecha == null || in.fecha.isBlank()) {
            in.fecha = now;
        }
        in.actualizadoEn = (in.actualizadoEn != null && !in.actualizadoEn.isBlank()) ? in.actualizadoEn : now;
        if (in.nivelActual == null || in.nivelActual.isBlank()) {
            in.nivelActual = "Vendedor";
        }
        if (in.estado == null || in.estado.isBlank()) {
            in.estado = "ABIERTO";
        }
        if (in.prioridad == null || in.prioridad.isBlank()) {
            in.prioridad = "NORMAL";
        }
        if (in.destinatariosIniciales == null || in.destinatariosIniciales.isEmpty()) {
            in.destinatariosIniciales = new ArrayList<>(List.of("Vendedor", "Administrador"));
        }
        if (in.historial == null || in.historial.isEmpty()) {
            in.historial = new ArrayList<>(List.of(new EventoTicketWacoldo(
                    in.fecha,
                    "CREADO",
                    in.nombre,
                    in.esMock ? "Simulador Mock" : "Cliente (Contacto Web)",
                    null,
                    "Vendedor",
                    "Solicitud ingresada. Enrutada inicialmente a Vendedor y Administrador."
            )));
        }
        return in;
    }

    private static List<MensajeWacoldo> construirSemillaMock() {
        MensajeWacoldo t1 = new MensajeWacoldo();
        t1.id = "TCK-1001";
        t1.nombre = "Diego Morales";
        t1.correo = "diego.morales@duoc.cl";
        t1.asunto = "Consulta sobre despacho a Viña del Mar";
        t1.comentario = "Hola, quisiera saber cuánto tarda el envío de las Zapatillas Urbanas Flex a Viña del Mar y si puedo retirar en sucursal.";
        t1.contenido = t1.comentario;
        t1.fecha = "2026-12-03T11:15:00.000Z";
        t1.actualizadoEn = "2026-12-03T11:15:00.000Z";
        t1.prioridad = "NORMAL";
        t1.estado = "ABIERTO";
        t1.nivelActual = "Vendedor";
        t1.esMock = true;
        t1.destinatariosIniciales = new ArrayList<>(List.of("Vendedor", "Administrador"));
        t1.historial = new ArrayList<>(List.of(
                new EventoTicketWacoldo("2026-12-03T11:15:00.000Z", "CREADO", "Diego Morales", "Cliente (Formulario / Mock)",
                        null, "Vendedor", "Solicitud de contacto ingresada. Visible simultáneamente para Vendedor y Administrador.")
        ));

        MensajeWacoldo t2 = new MensajeWacoldo();
        t2.id = "TCK-1002";
        t2.nombre = "Fernanda Pino";
        t2.correo = "fernanda.pino@gmail.com";
        t2.asunto = "Garantía por Lámpara LED sin carga USB";
        t2.comentario = "Recibí la Lámpara de Escritorio LED pero el puerto USB integrado no entrega energía. Solicito reposición sin costo.";
        t2.contenido = t2.comentario;
        t2.fecha = "2026-12-03T10:20:00.000Z";
        t2.actualizadoEn = "2026-12-03T10:45:00.000Z";
        t2.prioridad = "ALTA";
        t2.estado = "ESCALADO_ADMIN";
        t2.nivelActual = "Administrador";
        t2.esMock = true;
        t2.destinatariosIniciales = new ArrayList<>(List.of("Vendedor", "Administrador"));
        t2.historial = new ArrayList<>(List.of(
                new EventoTicketWacoldo("2026-12-03T10:20:00.000Z", "CREADO", "Fernanda Pino", "Cliente (Formulario / Mock)",
                        null, "Vendedor", "Solicitud recibida en bandeja operativa (Vendedor y Administrador)."),
                new EventoTicketWacoldo("2026-12-03T10:45:00.000Z", "ESCALADO", "Vendedor", "Vendedor",
                        "Vendedor", "Administrador", "Stock crítico en PRD-005; se escala a Administrador para autorizar reposición por garantía.")
        ));

        MensajeWacoldo t3 = new MensajeWacoldo();
        t3.id = "TCK-1003";
        t3.nombre = "Javiera Contreras";
        t3.correo = "javiera.contreras@profesor.duoc.cl";
        t3.asunto = "Discrepancia de facturación y liberación de convenio Duoc";
        t3.comentario = "Nuestro pedido institucional quedó retenido pese al pago confirmado. Necesitamos liberación excepcional y ajuste de factura.";
        t3.contenido = t3.comentario;
        t3.fecha = "2026-12-03T09:05:00.000Z";
        t3.actualizadoEn = "2026-12-03T09:50:00.000Z";
        t3.prioridad = "CRITICA";
        t3.estado = "ESCALADO_SUPERADMIN";
        t3.nivelActual = "SuperAdmin";
        t3.esMock = true;
        t3.destinatariosIniciales = new ArrayList<>(List.of("Vendedor", "Administrador"));
        t3.historial = new ArrayList<>(List.of(
                new EventoTicketWacoldo("2026-12-03T09:05:00.000Z", "CREADO", "Javiera Contreras", "Cliente (Formulario / Mock)",
                        null, "Vendedor", "Solicitud recibida en bandeja operativa (Vendedor y Administrador)."),
                new EventoTicketWacoldo("2026-12-03T09:25:00.000Z", "ESCALADO", "Vendedor", "Vendedor",
                        "Vendedor", "Administrador", "Supera atribuciones de ventas; se deriva a Administrador para revisión contable."),
                new EventoTicketWacoldo("2026-12-03T09:50:00.000Z", "ESCALADO", "Admin", "Administrador",
                        "Administrador", "SuperAdmin", "Requiere autorización maestra de super-admin para ajuste financiero y desbloqueo de convenio.")
        ));

        return List.of(t1, t2, t3);
    }
}
