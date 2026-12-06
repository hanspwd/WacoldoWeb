package cl.wacoldo.pedidos.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;

@Embeddable
public class OrdenItemWacoldo {

    @Column(length = 40)
    public String codigo;

    @Column(length = 150)
    public String nombre;

    @Column(precision = 14, scale = 2)
    public BigDecimal precio;

    public int cantidad;

    public int stock;

    @Column(length = 300)
    public String imagen;

    public OrdenItemWacoldo() {}
}
