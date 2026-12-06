package cl.wacoldo.pedidos.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ordenes_wacoldo")
public class OrdenWacoldo {

    @Id
    @Column(length = 60)
    public String id;

    @Column(length = 120)
    public String clienteCorreo;

    @Column(length = 140)
    public String clienteNombre;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ordenes_wacoldo_items", joinColumns = @JoinColumn(name = "orden_id"))
    public List<OrdenItemWacoldo> items = new ArrayList<>();

    @Column(precision = 14, scale = 2)
    public BigDecimal subtotal;

    @Column(precision = 14, scale = 2)
    public BigDecimal descuento;

    public int porcentajeDescuento;

    @Column(length = 60)
    public String cuponAplicado;

    @Column(precision = 14, scale = 2)
    public BigDecimal total;

    @Column(length = 30)
    public String estado;

    @Column(length = 50)
    public String fechaCreacion;

    public OrdenWacoldo() {}
}
