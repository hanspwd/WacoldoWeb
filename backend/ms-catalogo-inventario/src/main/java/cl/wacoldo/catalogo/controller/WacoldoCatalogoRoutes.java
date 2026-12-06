package cl.wacoldo.catalogo.controller;

import cl.wacoldo.catalogo.model.ProductoWacoldo;
import cl.wacoldo.catalogo.repository.ProductoCatalogoRepo;
import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.RouterFunctions;
import org.springframework.web.servlet.function.ServerResponse;

@Configuration
public class WacoldoCatalogoRoutes implements WebMvcConfigurer {

    public record DescuentoItem(String codigo, int cantidad) {}
    public record DescuentoStockPayload(List<DescuentoItem> items) {}

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Bean
    public CommandLineRunner wacoldoCatalogoSeeder(ProductoCatalogoRepo repo) {
        return args -> {
            if (repo.count() > 0) return;
            String ts = Instant.now().toString();
            repo.saveAll(List.of(
                    new ProductoWacoldo("PRD-001", "Auriculares Inalámbricos Pro",
                            "Auriculares con cancelación activa de ruido, 30 horas de batería y micrófono integrado para llamadas.",
                            BigDecimal.valueOf(49990), 25, 5, "Tecnología", "/img/ariculares_inalambricos.png", ts),
                    new ProductoWacoldo("PRD-002", "Teclado Mecánico RGB",
                            "Teclado mecánico con switches táctiles, retroiluminación RGB personalizable y reposamuñecas magnético.",
                            BigDecimal.valueOf(35990), 40, 8, "Tecnología", "/img/teclado_mecanico.png", ts),
                    new ProductoWacoldo("PRD-003", "Polera Algodón Premium",
                            "Polera de algodón 100% peinado, corte regular y variedad de colores disponibles.",
                            BigDecimal.valueOf(12990), 60, 10, "Ropa", "/img/polera_algodon.png", ts),
                    new ProductoWacoldo("PRD-004", "Zapatillas Urbanas Flex",
                            "Zapatillas ligeras con suela amortiguada, ideales para el uso diario y actividades deportivas livianas.",
                            BigDecimal.valueOf(42990), 32, 6, "Deportes", "/img/zapatillas_flex.png", ts),
                    new ProductoWacoldo("PRD-005", "Lámpara de Escritorio LED",
                            "Lámpara con 3 niveles de brillo, tinte de luz ajustable y puerto USB para cargar dispositivos.",
                            BigDecimal.valueOf(19990), 3, 5, "Hogar", "/img/lampara_led.png", ts),
                    new ProductoWacoldo("PRD-006", "Termo Acero Inoxidable 1L",
                            "Termo de acero inoxidable que mantiene la temperatura por 12 horas, con tapa hermética.",
                            BigDecimal.valueOf(15990), 0, 4, "Hogar", "/img/termo.png", ts),
                    new ProductoWacoldo("PRD-007", "Café de Grano Premium 500g",
                            "Mezcla de granos arábica y robusta con notas a chocolate y caramelo, tueste medio.",
                            BigDecimal.valueOf(8990), 80, 15, "Alimentos", "/img/cafe.png", ts),
                    new ProductoWacoldo("PRD-008", "Botella Deportiva 750ml",
                            "Botella de acero inoxidable libre de BPA con tapa antiderrame, apta para bebidas frías y calientes.",
                            BigDecimal.ZERO, 50, 10, "Deportes", "/img/botella_deportive.png", ts)
            ));
        };
    }

    @Bean
    public RouterFunction<ServerResponse> wacoldoCatalogoEndpoints(
            ProductoCatalogoRepo repo,
            TransactionTemplate tx
    ) {
        String base = "/api/v1/productos/catalogo";
        Sort ordenCodigo = Sort.by("codigo");

        return RouterFunctions.route()
                .GET(base, req -> ServerResponse.ok().body(repo.findAll(ordenCodigo)))
                .POST(base + "/descontar-stock", req -> {
                    DescuentoStockPayload body = req.body(DescuentoStockPayload.class);
                    String ts = Instant.now().toString();
                    tx.executeWithoutResult(status -> {
                        if (body.items() == null) return;
                        for (DescuentoItem item : body.items()) {
                            if (item.codigo() == null) continue;
                            repo.findByCodigoIgnoreCase(item.codigo().trim()).ifPresent(prod -> {
                                prod.stock = Math.max(0, prod.stock - Math.max(0, item.cantidad()));
                                prod.actualizadoEn = ts;
                                repo.save(prod);
                            });
                        }
                    });
                    return ServerResponse.ok().body(repo.findAll(ordenCodigo));
                })
                .GET(base + "/{codigo}", req -> {
                    String codigo = req.pathVariable("codigo").trim();
                    return repo.findByCodigoIgnoreCase(codigo)
                            .map(p -> ServerResponse.ok().body(p))
                            .orElseGet(() -> ServerResponse.status(404)
                                    .body(Map.of("mensaje", "Producto no encontrado en catalogo Wacoldo")));
                })
                .POST(base, req -> {
                    ProductoWacoldo p = normalizar(req.body(ProductoWacoldo.class), null);
                    ProductoWacoldo saved = repo.save(p);
                    return ServerResponse.created(URI.create(base + "/" + saved.codigo)).body(saved);
                })
                .PUT(base + "/{codigo}", req -> {
                    String codigo = req.pathVariable("codigo").trim();
                    ProductoWacoldo p = normalizar(req.body(ProductoWacoldo.class), codigo);
                    return ServerResponse.ok().body(repo.save(p));
                })
                .DELETE(base + "/{codigo}", req -> {
                    String codigo = req.pathVariable("codigo").trim();
                    repo.findByCodigoIgnoreCase(codigo).ifPresent(repo::delete);
                    return ServerResponse.noContent().build();
                })
                .build();
    }

    private static ProductoWacoldo normalizar(ProductoWacoldo in, String codigoPath) {
        String codigoFinal = (codigoPath != null && !codigoPath.isBlank()) ? codigoPath : in.codigo;
        in.codigo = codigoFinal != null ? codigoFinal.trim() : "";
        in.nombre = in.nombre != null ? in.nombre.trim() : "";
        in.descripcion = in.descripcion != null ? in.descripcion.trim() : "";
        in.precio = in.precio != null ? in.precio : BigDecimal.ZERO;
        in.stock = Math.max(0, in.stock);
        in.stockCritico = Math.max(0, in.stockCritico);
        in.categoria = in.categoria != null ? in.categoria.trim() : "";
        in.imagen = in.imagen != null ? in.imagen.trim() : "";
        in.actualizadoEn = Instant.now().toString();
        return in;
    }
}
