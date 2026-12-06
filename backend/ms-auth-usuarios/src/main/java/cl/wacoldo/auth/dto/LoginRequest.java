package cl.wacoldo.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record LoginRequest(
        @NotBlank(message = "El correo es obligatorio") String correo,
        String password,
        String contrasena
) {
    public String claveEfectiva() {
        if (password != null && !password.isBlank()) {
            return password;
        }
        return contrasena != null ? contrasena : "";
    }
}
