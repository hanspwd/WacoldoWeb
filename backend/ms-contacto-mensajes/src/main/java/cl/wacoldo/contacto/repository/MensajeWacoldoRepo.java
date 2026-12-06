package cl.wacoldo.contacto.repository;

import cl.wacoldo.contacto.model.MensajeWacoldo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MensajeWacoldoRepo extends JpaRepository<MensajeWacoldo, String> {
}
