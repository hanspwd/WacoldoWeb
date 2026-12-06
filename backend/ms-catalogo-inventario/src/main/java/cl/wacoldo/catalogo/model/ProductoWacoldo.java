package cl.wacoldo.catalogo.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "productos_wacoldo")
public class ProductoWacoldo {

    @Id
    @Column(length = 40)
    public String codigo;

    @Column(nullable = false, length = 150)
    public String nombre;

    @Column(length = 1000)
    public String descripcion;

    @Column(nullable = false, precision = 14, scale = 2)
    public BigDecimal precio;

    @Column(nullable = false)
    public int stock;

    @Column(nullable = false)
    public int stockCritico;

    @Column(nullable = false, length = 80)
    public String categoria;

    @Column(length = 300)
    public String imagen;

    @Column(length = 50)
    public String actualizadoEn;

    public ProductoWacoldo() {}

    public ProductoWacoldo(
            String codigo, String nombre, String descripcion, BigDecimal precio,
            int stock, int stockCritico, String categoria, String imagen, String actualizadoEn
    ) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = precio;
        this.stock = stock;
        this.stockCritico = stockCritico;
        this.categoria = categoria;
        this.imagen = imagen;
        this.actualizadoEn = actualizadoEn;
    }
}
