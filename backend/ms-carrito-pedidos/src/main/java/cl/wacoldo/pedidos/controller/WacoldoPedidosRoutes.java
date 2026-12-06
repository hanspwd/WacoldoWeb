package cl.wacoldo.pedidos.controller;

import cl.wacoldo.pedidos.model.OrdenWacoldo;
import cl.wacoldo.pedidos.repository.OrdenWacoldoRepo;
import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.RouterFunctions;
import org.springframework.web.servlet.function.ServerResponse;

@Configuration
public class WacoldoPedidosRoutes implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Bean
    public RouterFunction<ServerResponse> wacoldoPedidosEndpoints(OrdenWacoldoRepo repo) {
        String base = "/api/v1/pedidos/ordenes";
        return RouterFunctions.route()
                .GET(base, req -> ServerResponse.ok().body(repo.findAll()))
                .GET(base + "/{id}", req -> repo.findById(req.pathVariable("id").trim())
                        .map(o -> ServerResponse.ok().body(o))
                        .orElseGet(() -> ServerResponse.status(404)
                                .body(Map.of("mensaje", "Orden de compra no encontrada en Wacoldo"))))
                .POST(base, req -> {
                    OrdenWacoldo in = req.body(OrdenWacoldo.class);
                    if (in.id == null || in.id.isBlank()) {
                        String tail = String.valueOf(System.currentTimeMillis());
                        in.id = "WS-" + tail.substring(Math.max(0, tail.length() - 6));
                    }
                    if (in.items == null) {
                        in.items = new ArrayList<>();
                    }
                    if (in.subtotal == null) in.subtotal = BigDecimal.ZERO;
                    if (in.descuento == null) in.descuento = BigDecimal.ZERO;
                    if (in.total == null) in.total = BigDecimal.ZERO;
                    if (in.estado == null || in.estado.isBlank()) in.estado = "CONFIRMADA";
                    if (in.fechaCreacion == null || in.fechaCreacion.isBlank()) {
                        in.fechaCreacion = Instant.now().toString();
                    }
                    OrdenWacoldo saved = repo.save(in);
                    return ServerResponse.created(URI.create(base + "/" + saved.id)).body(saved);
                })
                .build();
    }
}
