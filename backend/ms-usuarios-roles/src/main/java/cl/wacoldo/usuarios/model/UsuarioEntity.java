package cl.wacoldo.usuarios.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "usuarios")
@JsonIgnoreProperties(ignoreUnknown = true)
public class UsuarioEntity {

    @Id
    @Column(length = 80)
    private String id;

    @Column(length = 20)
    private String run;

    @Column(length = 24)
    private String rut;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(length = 120)
    private String apellidos;

    @Column(nullable = false, unique = true, length = 120)
    private String correo;

    @Column(length = 120)
    private String password;

    @Column(length = 30)
    private String telefono;

    @Column(length = 30)
    private String fechaNacimiento;

    @Column(nullable = false, length = 30)
    private String tipo;

    @Column(length = 100)
    private String region;

    @Column(length = 100)
    private String comuna;

    @Column(length = 320)
    private String direccion;

    @Column(length = 50)
    private String creadoEn;

    @Column(length = 50)
    private String actualizadoEn;

    @Transient
    private String contrasenaInicial;

    @Transient
    private String rol;

    public UsuarioEntity() {}

    public String getContrasenaInicial() { return contrasenaInicial; }
    public void setContrasenaInicial(String contrasenaInicial) { this.contrasenaInicial = contrasenaInicial; }
    public String getRol() { return rol; }
    public void setRol(String rol) { this.rol = rol; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getRun() { return run; }
    public void setRun(String run) { this.run = run; }
    public String getRut() { return rut; }
    public void setRut(String rut) { this.rut = rut; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getApellidos() { return apellidos; }
    public void setApellidos(String apellidos) { this.apellidos = apellidos; }
    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getTelefono() { return telefono; }
    public void setTelefono(String telefono) { this.telefono = telefono; }
    public String getFechaNacimiento() { return fechaNacimiento; }
    public void setFechaNacimiento(String fechaNacimiento) { this.fechaNacimiento = fechaNacimiento; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public String getRegion() { return region; }
    public void setRegion(String region) { this.region = region; }
    public String getComuna() { return comuna; }
    public void setComuna(String comuna) { this.comuna = comuna; }
    public String getDireccion() { return direccion; }
    public void setDireccion(String direccion) { this.direccion = direccion; }
    public String getCreadoEn() { return creadoEn; }
    public void setCreadoEn(String creadoEn) { this.creadoEn = creadoEn; }
    public String getActualizadoEn() { return actualizadoEn; }
    public void setActualizadoEn(String actualizadoEn) { this.actualizadoEn = actualizadoEn; }
}
