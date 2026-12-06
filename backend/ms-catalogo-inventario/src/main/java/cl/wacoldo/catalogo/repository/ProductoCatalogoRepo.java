package cl.wacoldo.catalogo.repository;

import cl.wacoldo.catalogo.model.ProductoWacoldo;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductoCatalogoRepo extends JpaRepository<ProductoWacoldo, String> {
    Optional<ProductoWacoldo> findByCodigoIgnoreCase(String codigo);
}
