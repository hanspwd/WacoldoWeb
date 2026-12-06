package cl.wacoldo.auth.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "auth_sessions")
public class AuthSession {

    @Id
    @Column(length = 64)
    private String jti;

    @Column(nullable = false, length = 120)
    private String correo;

    @Column(nullable = false, length = 40)
    private String tipo;

    @Column(nullable = false)
    private Instant emitidoEn;

    @Column(nullable = false)
    private Instant expiraEn;

    @Column(nullable = false)
    private boolean revocado;

    public AuthSession() {
    }

    public AuthSession(String jti, String correo, String tipo, Instant emitidoEn, Instant expiraEn, boolean revocado) {
        this.jti = jti;
        this.correo = correo;
        this.tipo = tipo;
        this.emitidoEn = emitidoEn;
        this.expiraEn = expiraEn;
        this.revocado = revocado;
    }

    public String getJti() {
        return jti;
    }

    public void setJti(String jti) {
        this.jti = jti;
    }

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = correo;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public Instant getEmitidoEn() {
        return emitidoEn;
    }

    public void setEmitidoEn(Instant emitidoEn) {
        this.emitidoEn = emitidoEn;
    }

    public Instant getExpiraEn() {
        return expiraEn;
    }

    public void setExpiraEn(Instant expiraEn) {
        this.expiraEn = expiraEn;
    }

    public boolean isRevocado() {
        return revocado;
    }

    public void setRevocado(boolean revocado) {
        this.revocado = revocado;
    }
}
