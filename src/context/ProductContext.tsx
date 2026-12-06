import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { Producto } from '@/types';
import { CATEGORIAS, CLAVE_CATALOGO } from '@/data';
import { suscribirCambiosStorage } from '@/services/storage';
import {
  descontarStockMicroservicio,
  eliminarProductoMicroservicio,
  guardarProductoMicroservicio,
  normalizarProducto,
  obtenerProductosAlmacenados,
  persistirProductos,
  sincronizarProductosMicroservicio,
} from '@/services/productService';

interface ProductContextType {
  productos: Producto[];
  categorias: string[];
  obtenerProducto: (codigo: string) => Producto | undefined;
  guardarProducto: (producto: Producto, enEdicion: boolean) => { exito: boolean; mensaje: string };
  eliminarProducto: (codigo: string) => boolean;
  descontarStock: (items: Array<{ codigo: string; cantidad: number }>) => void;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

/**
 * Proveedor reactivo de catálogo e inventario (`ProductProvider`).
 * Persiste los cambios de forma síncrona mediante `productService` y sincroniza
 * en segundo plano con el microservicio Spring Boot `ms-catalogo-inventario` (:8083).
 */
export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [productos, setProductos] = useState<Producto[]>(() => obtenerProductosAlmacenados());

  useEffect(() => {
    return suscribirCambiosStorage(CLAVE_CATALOGO, () => {
      setProductos(obtenerProductosAlmacenados());
    });
  }, []);

  useEffect(() => {
    if (!MICROSERVICES_CONFIG.habilitado) return;
    let cancelado = false;

    void sincronizarProductosMicroservicio().then((respuesta) => {
      if (cancelado || !respuesta.ok || !Array.isArray(respuesta.data) || respuesta.data.length === 0) {
        return;
      }
      const sincronizados = persistirProductos(respuesta.data);
      setProductos(sincronizados);
    });

    return () => {
      cancelado = true;
    };
  }, []);

  const obtenerProducto = useCallback(
    (codigo: string) =>
      productos.find(
        (producto) => producto.codigo.toLowerCase() === codigo.trim().toLowerCase()
      ),
    [productos]
  );

  const guardarProducto = useCallback((producto: Producto, enEdicion: boolean) => {
    const listaActual = obtenerProductosAlmacenados();
    const normalizado = normalizarProducto(producto);

    if (!enEdicion) {
      if (
        listaActual.some(
          (item) => item.codigo.toLowerCase() === normalizado.codigo.toLowerCase()
        )
      ) {
        return { exito: false, mensaje: 'Ya existe un producto con este código.' };
      }
      const nuevaLista = persistirProductos([...listaActual, normalizado]);
      setProductos(nuevaLista);
    } else {
      const nuevaLista = persistirProductos(
        listaActual.map((item) =>
          item.codigo.toLowerCase() === normalizado.codigo.toLowerCase()
            ? normalizado
            : item
        )
      );
      setProductos(nuevaLista);
    }

    void guardarProductoMicroservicio(normalizado, enEdicion);

    return {
      exito: true,
      mensaje: enEdicion ? 'Producto actualizado con éxito.' : 'Producto creado con éxito.',
    };
  }, []);

  const eliminarProducto = useCallback((codigo: string) => {
    const codigoNorm = codigo.trim().toLowerCase();
    const listaActual = obtenerProductosAlmacenados();
    const nuevaLista = persistirProductos(
      listaActual.filter((producto) => producto.codigo.toLowerCase() !== codigoNorm)
    );
    setProductos(nuevaLista);
    void eliminarProductoMicroservicio(codigo);
    return true;
  }, []);

  const descontarStock = useCallback(
    (itemsCompra: Array<{ codigo: string; cantidad: number }>) => {
      const mapaCantidades = new Map(
        itemsCompra.map((item) => [item.codigo.toLowerCase(), item.cantidad])
      );
      const listaActual = obtenerProductosAlmacenados();
      const actualizada = persistirProductos(
        listaActual.map((producto) => {
          const comprado = mapaCantidades.get(producto.codigo.toLowerCase());
          if (!comprado) return producto;
          return {
            ...producto,
            stock: Math.max(0, producto.stock - comprado),
            actualizadoEn: new Date().toISOString(),
          };
        })
      );
      setProductos(actualizada);
      void descontarStockMicroservicio(itemsCompra);
    },
    []
  );

  const value = useMemo(
    () => ({
      productos,
      categorias: CATEGORIAS,
      obtenerProducto,
      guardarProducto,
      eliminarProducto,
      descontarStock,
    }),
    [productos, obtenerProducto, guardarProducto, eliminarProducto, descontarStock]
  );

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts debe usarse dentro de ProductProvider');
  }
  return context;
};
