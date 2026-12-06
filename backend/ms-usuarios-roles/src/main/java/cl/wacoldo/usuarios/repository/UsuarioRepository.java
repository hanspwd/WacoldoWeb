package cl.wacoldo.usuarios.repository;

import cl.wacoldo.usuarios.model.UsuarioEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<UsuarioEntity, String> {
    Optional<UsuarioEntity> findByCorreoIgnoreCase(String correo);
    void deleteByCorreoIgnoreCase(String correo);
}
