package cl.wacoldo.usuarios.controller;

import cl.wacoldo.usuarios.model.UsuarioEntity;
import cl.wacoldo.usuarios.repository.UsuarioRepository;
import java.net.URI;
import java.time.Instant;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.RouterFunctions;
import org.springframework.web.servlet.function.ServerResponse;

@Configuration
public class WacoldoUsuariosRoutes {

    @Bean
    public RouterFunction<ServerResponse> wacoldoUsuariosEndpoints(
            UsuarioRepository repo,
            TransactionTemplate tx
    ) {
        String base = "/api/v1/usuarios/personal-y-clientes";
        return RouterFunctions.route()
                .GET(base, req -> ServerResponse.ok().body(repo.findAll()))
                .GET(base + "/{correo}", req -> {
                    String correo = req.pathVariable("correo").trim().toLowerCase();
                    return repo.findByCorreoIgnoreCase(correo)
                            .map(u -> ServerResponse.ok().body(u))
                            .orElseGet(() -> ServerResponse.status(404)
                                    .body(Map.of("mensaje", "Cuenta no registrada en Wacoldo")));
                })
                .POST(base, req -> {
                    UsuarioEntity payload = req.body(UsuarioEntity.class);
                    UsuarioEntity saved = guardarCuentaWacoldo(repo, payload, payload.getCorreo());
                    return ServerResponse.created(URI.create(base + "/" + saved.getCorreo())).body(saved);
                })
                .POST("/api/v1/usuarios/registro", req -> {
                    UsuarioEntity payload = req.body(UsuarioEntity.class);
                    UsuarioEntity saved = guardarCuentaWacoldo(repo, payload, payload.getCorreo());
                    return ServerResponse.created(URI.create(base + "/" + saved.getCorreo())).body(saved);
                })
                .PUT(base + "/{correo}", req -> {
                    String original = req.pathVariable("correo").trim().toLowerCase();
                    UsuarioEntity payload = req.body(UsuarioEntity.class);
                    UsuarioEntity saved = guardarCuentaWacoldo(repo, payload, original);
                    return ServerResponse.ok().body(saved);
                })
                .PUT("/api/v1/usuarios/por-correo/{correo}", req -> {
                    String original = req.pathVariable("correo").trim().toLowerCase();
                    UsuarioEntity payload = req.body(UsuarioEntity.class);
                    UsuarioEntity saved = guardarCuentaWacoldo(repo, payload, original);
                    return ServerResponse.ok().body(saved);
                })
                .DELETE(base + "/{correo}", req -> {
                    String correo = req.pathVariable("correo").trim().toLowerCase();
                    if ("superadmin@duoc.cl".equals(correo)) {
                        return ServerResponse.badRequest()
                                .body(Map.of("mensaje", "La cuenta raiz super-admin esta protegida"));
                    }
                    tx.executeWithoutResult(status -> repo.deleteByCorreoIgnoreCase(correo));
                    return ServerResponse.noContent().build();
                })
                .build();
    }

    private static UsuarioEntity guardarCuentaWacoldo(
            UsuarioRepository repo,
            UsuarioEntity in,
            String lookupEmail
    ) {
        String now = Instant.now().toString();
        String correoNorm = (in.getCorreo() != null ? in.getCorreo() : lookupEmail).trim().toLowerCase();
        UsuarioEntity target = repo.findByCorreoIgnoreCase(
                lookupEmail != null ? lookupEmail.trim().toLowerCase() : correoNorm
        ).orElseGet(UsuarioEntity::new);

        if (target.getId() == null || target.getId().isBlank()) {
            String suffix = (in.getRun() != null && !in.getRun().isBlank()) ? in.getRun() : correoNorm;
            target.setId(in.getId() != null && !in.getId().isBlank() ? in.getId() : "USR-" + suffix);
        }
        if (target.getCreadoEn() == null || target.getCreadoEn().isBlank()) {
            target.setCreadoEn(in.getCreadoEn() != null && !in.getCreadoEn().isBlank() ? in.getCreadoEn() : now);
        }

        target.setCorreo(correoNorm);
        target.setRun(orEmpty(in.getRun()));
        target.setRut(orEmpty(in.getRut()));
        target.setNombre(orEmpty(in.getNombre()));
        target.setApellidos(orEmpty(in.getApellidos()));
        String claveEntrante = (in.getPassword() != null && !in.getPassword().isBlank())
                ? in.getPassword()
                : in.getContrasenaInicial();
        if (claveEntrante != null && !claveEntrante.isBlank()) {
            target.setPassword(claveEntrante);
        } else if (target.getPassword() == null) {
            target.setPassword("");
        }
        target.setTelefono(orEmpty(in.getTelefono()));
        target.setFechaNacimiento(orEmpty(in.getFechaNacimiento()));
        String tipoResuelto = in.getTipo();
        if ((tipoResuelto == null || tipoResuelto.isBlank()) && in.getRol() != null) {
            tipoResuelto = switch (in.getRol().toUpperCase()) {
                case "SUPER_ADMIN", "ROLE_SUPER_ADMIN" -> "SuperAdmin";
                case "ADMIN", "ROLE_ADMIN" -> "Administrador";
                case "VENDEDOR", "ROLE_VENDEDOR" -> "Vendedor";
                default -> "Cliente";
            };
        }
        target.setTipo(tipoResuelto != null && !tipoResuelto.isBlank() ? tipoResuelto : "Cliente");
        target.setRegion(orEmpty(in.getRegion()));
        target.setComuna(orEmpty(in.getComuna()));
        target.setDireccion(orEmpty(in.getDireccion()));
        target.setActualizadoEn(now);
        return repo.save(target);
    }

    private static String orEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}
