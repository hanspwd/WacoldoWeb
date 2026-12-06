package cl.wacoldo.auth.controller;

import cl.wacoldo.auth.dto.AuthTokenResponse;
import cl.wacoldo.auth.dto.LoginRequest;
import cl.wacoldo.auth.dto.UsuarioDto;
import cl.wacoldo.auth.model.AuthSession;
import cl.wacoldo.auth.repository.AuthSessionRepository;
import cl.wacoldo.auth.security.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Login JWT, validación y revocación de sesiones Wacoldo Store")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private static final Map<String, UsuarioDto> FALLBACK_USERS = Map.of(
            "superadmin@duoc.cl", new UsuarioDto(
                    "USR-999999999", "999999999", "99.999.999-9", "Super-Admin", "Root Sistema",
                    "superadmin@duoc.cl", "super123", "999999999", "", "SuperAdmin",
                    "Metropolitana de Santiago", "Santiago", "Casa matriz · Control Central", null, null
            ),
            "admin@duoc.cl", new UsuarioDto(
                    "USR-111111111", "111111111", "11.111.111-1", "Admin", "Tienda",
                    "admin@duoc.cl", "admin123", "", "", "Administrador",
                    "Metropolitana de Santiago", "Santiago", "Casa matriz", null, null
            ),
            "vendedor@duoc.cl", new UsuarioDto(
                    "USR-222222222", "222222222", "22.222.222-2", "Vendedor", "Tienda",
                    "vendedor@duoc.cl", "vende123", "", "", "Vendedor",
                    "Metropolitana de Santiago", "Santiago", "Casa matriz", null, null
            )
    );

    private final RestClient usersRestClient;
    private final JwtService jwtService;
    private final AuthSessionRepository sessionRepository;

    public AuthController(
            RestClient.Builder restClientBuilder,
            @Value("${wacoldo.users-service-url}") String usersServiceUrl,
            JwtService jwtService,
            AuthSessionRepository sessionRepository
    ) {
        this.usersRestClient = restClientBuilder.baseUrl(usersServiceUrl).build();
        this.jwtService = jwtService;
        this.sessionRepository = sessionRepository;
    }

    @PostMapping("/login")
    @Operation(summary = "Autenticar usuario y emitir token JWT")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        String correo = request.correo().trim().toLowerCase();
        String rawPass = request.claveEfectiva();
        String password = rawPass.trim();

        Optional<UsuarioDto> usuarioOpt = buscarUsuario(correo);
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Credenciales inválidas. Usuario no encontrado."));
        }

        UsuarioDto usuario = usuarioOpt.get();
        String storedPass = usuario.password() != null ? usuario.password() : "";
        if (!storedPass.equals(rawPass) && !storedPass.equals(password)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Credenciales inválidas. Contraseña incorrecta."));
        }

        Instant now = Instant.now();
        long expSeconds = jwtService.getExpirationSeconds();
        Instant expiresAt = now.plusSeconds(expSeconds);
        String jti = UUID.randomUUID().toString();
        String token = jwtService.generateToken(jti, usuario.correo(), usuario.tipo(), now, expiresAt);

        sessionRepository.save(new AuthSession(jti, usuario.correo(), usuario.tipo(), now, expiresAt, false));

        String rolCanonico = switch (usuario.tipo() != null ? usuario.tipo() : "") {
            case "SuperAdmin" -> "ROLE_SUPER_ADMIN";
            case "Administrador" -> "ROLE_ADMIN";
            case "Vendedor" -> "ROLE_VENDEDOR";
            default -> "ROLE_CLIENTE";
        };

        return ResponseEntity.ok(new AuthTokenResponse(
                token,
                "Bearer",
                expSeconds,
                expSeconds * 1000L,
                Math.abs((long) usuario.correo().hashCode()),
                usuario.correo(),
                rolCanonico,
                usuario
        ));
    }

    @PostMapping("/logout")
    @Operation(summary = "Revocar token JWT activo")
    public ResponseEntity<Map<String, Object>> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String token = extractBearer(authHeader);
        if (token == null && body != null && body.get("token") != null) {
            token = body.get("token").trim();
        }
        if (token != null && !token.isEmpty()) {
            Map<String, Object> claims = jwtService.parseAndValidate(token);
            if (claims != null && claims.get("jti") instanceof String jti) {
                sessionRepository.findById(jti).ifPresent(session -> {
                    session.setRevocado(true);
                    sessionRepository.save(session);
                });
            }
        }
        return ResponseEntity.ok(Map.of("mensaje", "Sesión cerrada correctamente."));
    }

    @GetMapping("/validate")
    @Operation(summary = "Validar vigencia y revocación de un token JWT")
    public ResponseEntity<Map<String, Object>> validate(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        String token = extractBearer(authHeader);
        if (token == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("valido", false, "mensaje", "Token Bearer no proporcionado."));
        }
        Map<String, Object> claims = jwtService.parseAndValidate(token);
        if (claims == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("valido", false, "mensaje", "Token inválido o expirado."));
        }
        String jti = String.valueOf(claims.get("jti"));
        boolean revocado = sessionRepository.findById(jti).map(AuthSession::isRevocado).orElse(false);
        if (revocado) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("valido", false, "mensaje", "Token revocado."));
        }
        return ResponseEntity.ok(Map.of(
                "valido", true,
                "correo", claims.get("sub"),
                "rol", claims.get("role"),
                "jti", jti
        ));
    }

    @GetMapping("/usuarios")
    @Operation(summary = "Listar sesiones de autenticación emitidas")
    public ResponseEntity<List<AuthSession>> listarSesiones() {
        return ResponseEntity.ok(sessionRepository.findAll());
    }

    private Optional<UsuarioDto> buscarUsuario(String correo) {
        try {
            UsuarioDto remoto = usersRestClient.get()
                    .uri("/api/v1/usuarios/personal-y-clientes/{correo}", correo)
                    .retrieve()
                    .body(UsuarioDto.class);
            if (remoto != null && remoto.correo() != null) {
                return Optional.of(remoto);
            }
        } catch (Exception ex) {
            log.debug("Lookup remoto en ms-usuarios-roles no devolvió usuario para {}: {}", correo, ex.getMessage());
        }
        return Optional.ofNullable(FALLBACK_USERS.get(correo));
    }

    private static String extractBearer(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            return null;
        }
        String token = header.substring(7).trim();
        return token.isEmpty() ? null : token;
    }
}
