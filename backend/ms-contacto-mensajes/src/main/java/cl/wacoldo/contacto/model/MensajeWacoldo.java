package cl.wacoldo.contacto.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tickets_contacto_wacoldo")
@JsonIgnoreProperties(ignoreUnknown = true)
public class MensajeWacoldo {

    @Id
    @Column(length = 60)
    public String id;

    @Column(nullable = false, length = 120)
    public String nombre;

    @Column(nullable = false, length = 120)
    public String correo;

    @Column(length = 200)
    public String asunto;

    @Column(length = 1000)
    public String comentario;

    @Column(length = 1000)
    public String contenido;

    @Column(length = 50)
    public String fecha;

    @Column(length = 50)
    public String actualizadoEn;

    @Column(length = 30)
    public String prioridad;

    @Column(length = 40)
    public String estado;

    @Column(length = 40)
    public String nivelActual;

    @Column(length = 1000)
    public String respuestaResolucion;

    public boolean esMock;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "tickets_destinatarios_iniciales", joinColumns = @JoinColumn(name = "ticket_id"))
    @Column(name = "rol_destino", length = 40)
    public List<String> destinatariosIniciales = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "tickets_historial_eventos", joinColumns = @JoinColumn(name = "ticket_id"))
    @OrderColumn(name = "orden_evento")
    public List<EventoTicketWacoldo> historial = new ArrayList<>();

    public MensajeWacoldo() {}
}
