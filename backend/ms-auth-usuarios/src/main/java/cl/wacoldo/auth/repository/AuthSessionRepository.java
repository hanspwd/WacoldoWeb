package cl.wacoldo.auth.repository;

import cl.wacoldo.auth.model.AuthSession;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthSessionRepository extends JpaRepository<AuthSession, String> {
}
