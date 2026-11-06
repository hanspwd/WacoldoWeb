import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Usuario, TipoUsuario } from '@/types';
import { CLAVE_SESION, CLAVE_USUARIOS } from '@/data';
import { formatearRut, limpiarRut } from '@/utils/validaciones';
import { suscribirCambiosStorage } from '@/services/storage';
import {
  guardarUsuarioMicroservicio,
  limpiarSesionUsuario,
  normalizarUsuario,
  obtenerSesionAlmacenada,
  obtenerUsuariosAlmacenados,
  persistirSesionUsuario,
  persistirUsuarios,
} from '@/services/userService';

export interface RegistroUsuarioInput {
  rut: string;
  nombre: string;
  apellidos?: string;
  correo: string;
  password: string;
  telefono?: string;
  fechaNacimiento?: string;
  tipo?: TipoUsuario;
  region: string;
  comuna: string;
  direccion?: string;
}

export interface ResultadoGuardarUsuarioAdmin {
  exito: boolean;
  mensaje: string;
  campo?: 'run' | 'correo';
  usuario?: Usuario;
}

interface AuthContextType {
  user: Usuario | null;
  usuarios: Usuario[];
  personalAdministrativo: Usuario[];
  login: (
    correo: string,
    password: string
  ) => { exito: boolean; mensaje: string; tipo?: TipoUsuario; usuario?: Usuario };
  register: (datos: RegistroUsuarioInput) => {
    exito: boolean;
    mensaje: string;
    campo?: string;
    tipo?: TipoUsuario;
    usuario?: Usuario;
  };
  logout: () => void;
  guardarUsuarioAdmin: (
    usuario: Usuario,
    enEdicion: boolean,
    correoOriginal?: string,
    opciones?: { activarSesion?: boolean }
  ) => ResultadoGuardarUsuarioAdmin;
  eliminarUsuario: (correo: string) => boolean;
  cambiarSesionUsuario: (correo: string) => { exito: boolean; mensaje: string; usuario?: Usuario };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Proveedor reactivo de autenticación y gestión de usuarios (`AuthProvider`).
 *
 * - Mantiene sincronizado en tiempo real el estado en memoria (`useState`) con `localStorage`
 *   y `sessionStorage` a través de `userService` y eventos reactivos (`suscribirCambiosStorage`).
 * - Soporta el alta, edición, baja y autenticación tanto de Clientes como de Personal Administrativo
 *   (`Administrador` y `Vendedor`), dejando desacoplada la capa de servicios para microservicios REST.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuarios, setUsuarios] = useState<Usuario[]>(() => obtenerUsuariosAlmacenados());
  const [user, setUser] = useState<Usuario | null>(() => obtenerSesionAlmacenada());

  // Sincronización reactiva ante cambios en localStorage/sessionStorage (misma pestaña o multi-pestaña)
  useEffect(() => {
    return suscribirCambiosStorage([CLAVE_USUARIOS, CLAVE_SESION], (clave) => {
      if (clave === CLAVE_USUARIOS) {
        const actualizados = obtenerUsuariosAlmacenados();
        setUsuarios(actualizados);
      }
      if (clave === CLAVE_SESION) {
        setUser(obtenerSesionAlmacenada());
      }
    });
  }, []);

  const personalAdministrativo = useMemo(
    () =>
      usuarios.filter(
        (item) => item.tipo === 'Administrador' || item.tipo === 'Vendedor'
      ),
    [usuarios]
  );

  const login = useCallback(
    (correo: string, password: string) => {
      const emailNorm = correo.trim().toLowerCase();
      const passRaw = password;
      const passTrim = password.trim();

      // Consultamos tanto el estado reactivo actual como el almacenamiento persistido por seguridad
      const fuenteUsuarios =
        usuarios.length > 0 ? usuarios : obtenerUsuariosAlmacenados();

      const encontrado = fuenteUsuarios.find(
        (usuario) => usuario.correo.trim().toLowerCase() === emailNorm
      );

      if (
        !encontrado ||
        (encontrado.password !== passRaw && encontrado.password !== passTrim)
      ) {
        return {
          exito: false,
          mensaje: 'Credenciales inválidas. Revisa tu correo y contraseña.',
        };
      }

      const sesionNormalizada = persistirSesionUsuario(encontrado);
      setUser(sesionNormalizada);

      return {
        exito: true,
        mensaje: 'Sesión iniciada.',
        tipo: sesionNormalizada.tipo,
        usuario: sesionNormalizada,
      };
    },
    [usuarios]
  );

  const register = useCallback(
    (datos: RegistroUsuarioInput) => {
      const listaActual = obtenerUsuariosAlmacenados();
      const emailNorm = datos.correo.trim().toLowerCase();

      if (listaActual.some((usuario) => usuario.correo.trim().toLowerCase() === emailNorm)) {
        return { exito: false, campo: 'correo', mensaje: 'El correo ya está registrado.' };
      }

      const rutLimpio = limpiarRut(datos.rut);
      if (rutLimpio) {
        const existeRut = listaActual.some((usuario) => {
          const usuarioRut = limpiarRut(usuario.rut || usuario.run);
          return usuarioRut !== '' && usuarioRut === rutLimpio;
        });

        if (existeRut) {
          return { exito: false, campo: 'rut', mensaje: 'El RUT ya se encuentra registrado.' };
        }
      }

      const tipoCuenta: TipoUsuario = datos.tipo ?? 'Cliente';
      const nuevoUsuario = normalizarUsuario({
        run: rutLimpio,
        rut: formatearRut(datos.rut),
        nombre: datos.nombre,
        apellidos: datos.apellidos || '',
        correo: emailNorm,
        password: datos.password,
        telefono: datos.telefono || '',
        fechaNacimiento: datos.fechaNacimiento || '',
        tipo: tipoCuenta,
        region: datos.region,
        comuna: datos.comuna,
        direccion: datos.direccion || '',
      });

      const nuevaLista = persistirUsuarios([...listaActual, nuevoUsuario]);
      setUsuarios(nuevaLista);

      const sesionActiva = persistirSesionUsuario(nuevoUsuario);
      setUser(sesionActiva);

      void guardarUsuarioMicroservicio(nuevoUsuario, false);

      return {
        exito: true,
        mensaje:
          tipoCuenta === 'Cliente'
            ? 'Registro exitoso. ¡Bienvenido a Wacoldo Store!'
            : `Cuenta de ${tipoCuenta} registrada y activada con éxito.`,
        tipo: nuevoUsuario.tipo,
        usuario: nuevoUsuario,
      };
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    limpiarSesionUsuario();
  }, []);

  const guardarUsuarioAdmin = useCallback(
    (
      usuario: Usuario,
      enEdicion: boolean,
      correoOriginal?: string,
      opciones?: { activarSesion?: boolean }
    ): ResultadoGuardarUsuarioAdmin => {
      const listaActual = obtenerUsuariosAlmacenados();
      const usuarioNorm = normalizarUsuario(usuario);
      const emailNorm = usuarioNorm.correo;
      const originalNorm = correoOriginal?.trim().toLowerCase();

      // Validar unicidad de correo (al crear o si se cambió el correo durante la edición)
      const conflictoCorreo = listaActual.some((item) => {
        const itemEmail = item.correo.trim().toLowerCase();
        if (enEdicion && originalNorm && itemEmail === originalNorm) {
          return false;
        }
        return itemEmail === emailNorm;
      });

      if (conflictoCorreo) {
        return {
          exito: false,
          campo: 'correo',
          mensaje: 'El correo ya está registrado por otro usuario.',
        };
      }

      // Validar unicidad de RUN / RUT
      const rutLimpio = limpiarRut(usuarioNorm.rut || usuarioNorm.run);
      if (rutLimpio) {
        const conflictoRut = listaActual.some((item) => {
          const itemEmail = item.correo.trim().toLowerCase();
          if (enEdicion && originalNorm && itemEmail === originalNorm) {
            return false;
          }
          const itemRut = limpiarRut(item.rut || item.run);
          return itemRut !== '' && itemRut === rutLimpio;
        });

        if (conflictoRut) {
          return {
            exito: false,
            campo: 'run',
            mensaje: 'El RUN / RUT ingresado ya pertenece a otro usuario registrado.',
          };
        }
      }

      let nuevaLista: Usuario[];

      if (enEdicion && originalNorm) {
        const existeOriginal = listaActual.some(
          (item) => item.correo.trim().toLowerCase() === originalNorm
        );

        nuevaLista = existeOriginal
          ? listaActual.map((item) =>
              item.correo.trim().toLowerCase() === originalNorm
                ? {
                    ...item,
                    ...usuarioNorm,
                    password: usuarioNorm.password || item.password || '',
                    actualizadoEn: new Date().toISOString(),
                  }
                : item
            )
          : [...listaActual, usuarioNorm];
      } else {
        nuevaLista = [...listaActual, usuarioNorm];
      }

      const persistidos = persistirUsuarios(nuevaLista);
      setUsuarios(persistidos);

      const usuarioGuardado =
        persistidos.find((item) => item.correo === emailNorm) ?? usuarioNorm;

      // Si se editó el usuario actualmente en sesión o se solicitó activar su sesión inmediatamente
      if (
        opciones?.activarSesion ||
        (user &&
          (user.correo.trim().toLowerCase() === emailNorm ||
            (originalNorm && user.correo.trim().toLowerCase() === originalNorm)))
      ) {
        const sesionActualizada = persistirSesionUsuario(usuarioGuardado);
        setUser(sesionActualizada);
      }

      void guardarUsuarioMicroservicio(usuarioGuardado, enEdicion);

      return {
        exito: true,
        mensaje: enEdicion
          ? `Usuario ${usuarioGuardado.nombre} (${usuarioGuardado.tipo}) actualizado con éxito.`
          : `Usuario ${usuarioGuardado.nombre} (${usuarioGuardado.tipo}) registrado con éxito.`,
        usuario: usuarioGuardado,
      };
    },
    [user]
  );

  const eliminarUsuario = useCallback(
    (correo: string) => {
      const emailNorm = correo.trim().toLowerCase();
      const listaActual = obtenerUsuariosAlmacenados();
      const filtrados = listaActual.filter(
        (item) => item.correo.trim().toLowerCase() !== emailNorm
      );

      const persistidos = persistirUsuarios(filtrados);
      setUsuarios(persistidos);

      if (user && user.correo.trim().toLowerCase() === emailNorm) {
        logout();
      }

      return true;
    },
    [logout, user]
  );

  const cambiarSesionUsuario = useCallback((correo: string) => {
    const emailNorm = correo.trim().toLowerCase();
    const listaActual = obtenerUsuariosAlmacenados();
    const objetivo = listaActual.find(
      (item) => item.correo.trim().toLowerCase() === emailNorm
    );

    if (!objetivo) {
      return { exito: false, mensaje: 'No se encontró la cuenta seleccionada.' };
    }

    const sesion = persistirSesionUsuario(objetivo);
    setUser(sesion);

    return {
      exito: true,
      mensaje: `Sesión cambiada a ${sesion.nombre} (${sesion.tipo}).`,
      usuario: sesion,
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      usuarios,
      personalAdministrativo,
      login,
      register,
      logout,
      guardarUsuarioAdmin,
      eliminarUsuario,
      cambiarSesionUsuario,
    }),
    [
      user,
      usuarios,
      personalAdministrativo,
      login,
      register,
      logout,
      guardarUsuarioAdmin,
      eliminarUsuario,
      cambiarSesionUsuario,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};
