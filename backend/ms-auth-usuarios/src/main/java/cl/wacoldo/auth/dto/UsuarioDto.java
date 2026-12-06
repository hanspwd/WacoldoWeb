package cl.wacoldo.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record UsuarioDto(
        String id,
        String run,
        String rut,
        String nombre,
        String apellidos,
        String correo,
        String password,
        String telefono,
        String fechaNacimiento,
        String tipo,
        String region,
        String comuna,
        String direccion,
        String creadoEn,
        String actualizadoEn
) {
}
