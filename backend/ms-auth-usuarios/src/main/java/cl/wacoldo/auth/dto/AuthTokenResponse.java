package cl.wacoldo.auth.dto;

public record AuthTokenResponse(
        String token,
        String tipoToken,
        long expiraEnSegundos,
        UsuarioDto usuario
) {
}
