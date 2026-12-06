package cl.wacoldo.usuarios.config;

import cl.wacoldo.usuarios.model.UsuarioEntity;
import cl.wacoldo.usuarios.repository.UsuarioRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class UsuarioDataInitializer implements CommandLineRunner {

    private final UsuarioRepository repo;

    public UsuarioDataInitializer(UsuarioRepository repo) {
        this.repo = repo;
    }

    @Override
    public void run(String... args) {
        String ts = Instant.now().toString();
        List<UsuarioEntity> seeds = List.of(
                buildSeed("USR-999999999", "999999999", "99.999.999-9", "Super-Admin", "Root Sistema",
                        "superadmin@duoc.cl", "super123", "999999999", "SuperAdmin",
                        "Metropolitana de Santiago", "Santiago", "Casa matriz · Control Central", ts),
                buildSeed("USR-111111111", "111111111", "11.111.111-1", "Admin", "Tienda",
                        "admin@duoc.cl", "admin123", "", "Administrador",
                        "Metropolitana de Santiago", "Santiago", "Casa matriz", ts),
                buildSeed("USR-222222222", "222222222", "22.222.222-2", "Vendedor", "Tienda",
                        "vendedor@duoc.cl", "vende123", "", "Vendedor",
                        "Metropolitana de Santiago", "Santiago", "Casa matriz", ts)
        );

        for (UsuarioEntity seed : seeds) {
            if (repo.findByCorreoIgnoreCase(seed.getCorreo()).isEmpty()) {
                repo.save(seed);
            }
        }
    }

    private static UsuarioEntity buildSeed(
            String id, String run, String rut, String nombre, String apellidos,
            String correo, String password, String telefono, String tipo,
            String region, String comuna, String direccion, String ts
    ) {
        UsuarioEntity u = new UsuarioEntity();
        u.setId(id);
        u.setRun(run);
        u.setRut(rut);
        u.setNombre(nombre);
        u.setApellidos(apellidos);
        u.setCorreo(correo);
        u.setPassword(password);
        u.setTelefono(telefono);
        u.setFechaNacimiento("");
        u.setTipo(tipo);
        u.setRegion(region);
        u.setComuna(comuna);
        u.setDireccion(direccion);
        u.setCreadoEn(ts);
        u.setActualizadoEn(ts);
        return u;
    }
}
