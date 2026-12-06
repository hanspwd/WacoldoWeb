package cl.wacoldo.pedidos.repository;

import cl.wacoldo.pedidos.model.OrdenWacoldo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrdenWacoldoRepo extends JpaRepository<OrdenWacoldo, String> {
}
