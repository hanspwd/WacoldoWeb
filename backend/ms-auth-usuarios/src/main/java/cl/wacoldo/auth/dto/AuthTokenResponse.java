package cl.wacoldo.auth.dto;

public record AuthTokenResponse(
        String token,
        String tipoToken,
        long expiraEnSegundos,
        long expiracionMs,
        long usuarioId,
        String correo,
        String rol,
        UsuarioDto usuario
) {
}
