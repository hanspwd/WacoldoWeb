package cl.wacoldo.contacto.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
@JsonIgnoreProperties(ignoreUnknown = true)
public class EventoTicketWacoldo {

    @Column(length = 50)
    public String fecha;

    @Column(length = 30)
    public String accion;

    @Column(length = 120)
    public String actorNombre;

    @Column(length = 80)
    public String actorRol;

    @Column(length = 40)
    public String desdeNivel;

    @Column(length = 40)
    public String haciaNivel;

    @Column(length = 1000)
    public String nota;

    public EventoTicketWacoldo() {}

    public EventoTicketWacoldo(
            String fecha, String accion, String actorNombre, String actorRol,
            String desdeNivel, String haciaNivel, String nota
    ) {
        this.fecha = fecha;
        this.accion = accion;
        this.actorNombre = actorNombre;
        this.actorRol = actorRol;
        this.desdeNivel = desdeNivel;
        this.haciaNivel = haciaNivel;
        this.nota = nota;
    }
}
