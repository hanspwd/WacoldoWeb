import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Usuario, TipoUsuario } from '@/types';
import { CLAVE_SESION, CLAVE_USUARIOS, ETIQUETA_ROL } from '@/data';
import { formatearRut, limpiarRut } from '@/utils/validaciones';
import { MICROSERVICES_CONFIG } from '@/config/microservices';
import { suscribirCambiosStorage } from '@/services/storage';
import { cerrarSesionMicroservicio, loginMicroservicio } from '@/services/authService';
import { limpiarTokenAcceso, obtenerTokenAcceso } from '@/services/httpClient';
import {
  autenticarUsuarioMicroservicio,
  eliminarUsuarioMicroservicio,
  guardarUsuarioMicroservicio,
  limpiarSesionUsuario,
  normalizarUsuario,
  obtenerSesionAlmacenada,
  obtenerUsuariosAlmacenados,
  persistirSesionUsuario,
  persistirUsuarios,
  sincronizarUsuariosMicroservicio,
} from '@/services/userService';

/** Mapea el rol canónico del backend (ROLE_*) al tipo de usuario del frontend. */
function mapearRolATipo(rol?: string): TipoUsuario | null {
  switch (rol) {
    case 'ROLE_SUPER_ADMIN':
      return 'SuperAdmin';
    case 'ROLE_ADMIN':
      return 'Administrador';
    case 'ROLE_VENDEDOR':
      return 'Vendedor';
    case 'ROLE_CLIENTE':
    case 'ROLE_USER':
      return 'Cliente';
    default:
      return null;
  }
}

export interface RegistroUsuarioInput {
  rut: string;
  nombre: string;
  apellidos?: string;
  correo: string;
  password: string;
  telefono?: string;
  fechaNacimiento?: string;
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
  ) => Promise<{ exito: boolean; mensaje: string; tipo?: TipoUsuario; usuario?: Usuario }>;
  register: (datos: RegistroUsuarioInput) => Promise<{
    exito: boolean;
    mensaje: string;
    campo?: string;
    tipo?: TipoUsuario;
    usuario?: Usuario;
  }>;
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
 * Proveedor reactivo de autenticación y gestión de roles (`AuthProvider`).
 *
 * Jerarquía de permisos:
 * - `SuperAdmin` (`super-admin`): Único rol autorizado para crear, editar y administrar
 *   roles de personal (`Administrador` y `Vendedor`) y visualizar el detalle completo e interno del sistema.
 * - `Administrador` y `Vendedor`: Administran el catálogo e inventario de productos (sin crear usuarios ni clientes).
 * - `Cliente`: Se registra públicamente en `/registro` para comprar en la tienda.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuarios, setUsuarios] = useState<Usuario[]>(() => obtenerUsuariosAlmacenados());
  const [user, setUser] = useState<Usuario | null>(() => obtenerSesionAlmacenada());

  useEffect(() => {
    return suscribirCambiosStorage([CLAVE_USUARIOS, CLAVE_SESION], (clave) => {
      if (clave === CLAVE_USUARIOS) {
        setUsuarios(obtenerUsuariosAlmacenados());
      }
      if (clave === CLAVE_SESION) {
        setUser(obtenerSesionAlmacenada());
      }
    });
  }, []);

  useEffect(() => {
    if (!MICROSERVICES_CONFIG.habilitado) return;
    let cancelado = false;

    void sincronizarUsuariosMicroservicio().then((respuesta) => {
      if (cancelado || !respuesta.ok || !Array.isArray(respuesta.data) || respuesta.data.length === 0) {
        return;
      }
      const sincronizados = persistirUsuarios(respuesta.data);
      setUsuarios(sincronizados);
    });

    return () => {
      cancelado = true;
    };
  }, []);

  const personalAdministrativo = useMemo(
    () =>
      usuarios.filter(
        (item) =>
          item.tipo === 'SuperAdmin' ||
          item.tipo === 'Administrador' ||
          item.tipo === 'Vendedor'
      ),
    [usuarios]
  );

  const login = useCallback(
    async (correo: string, password: string) => {
      const emailNorm = correo.trim().toLowerCase();

      // 1) Intento contra el API Gateway (JWT en memoria). Si los microservicios están
      //    habilitados y responden credenciales válidas, se usa esa sesión.
      if (MICROSERVICES_CONFIG.habilitado) {
        const remoto = await loginMicroservicio(emailNorm, password);

        if (remoto.ok && remoto.data?.token) {
          const fuente = usuarios.length > 0 ? usuarios : obtenerUsuariosAlmacenados();
          const local = fuente.find((u) => u.correo.trim().toLowerCase() === emailNorm);
          const tipo = mapearRolATipo(remoto.data.rol) ?? local?.tipo ?? 'Cliente';
          const usuarioSesion = normalizarUsuario({
            ...(local ?? { run: '', region: '', comuna: '' }),
            id: String(remoto.data.usuarioId),
            correo: remoto.data.correo,
            tipo,
            nombre: local?.nombre ?? remoto.data.correo,
          });
          const sesion = persistirSesionUsuario(usuarioSesion);
          setUser(sesion);
          return {
            exito: true,
            mensaje: 'Sesión iniciada.',
            tipo: sesion.tipo,
            usuario: sesion,
          };
        }

        // 401/403: puede ser una cuenta que existe SOLO en local (registrada con el backend
        // caído). No cortamos aquí: se intenta el fallback local más abajo. Si tampoco existe
        // en local, recién ahí se devuelve "credenciales inválidas".
        if (remoto.status === 429) {
          return {
            exito: false,
            mensaje: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
          };
        }
        // status 0/503 => gateway no disponible: se continúa con el modo local reactivo.
      }

      // 2) Fallback local (modo reactivo sin backend)
      const passRaw = password;
      const passTrim = password.trim();
      const fuenteUsuarios = usuarios.length > 0 ? usuarios : obtenerUsuariosAlmacenados();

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

      // Best-effort: si esta cuenta existía SOLO en local (p. ej. se registró con el backend
      // caído), la damos de alta en el backend para que "fluya" de aquí en más.
      void guardarUsuarioMicroservicio(encontrado, false);

      void autenticarUsuarioMicroservicio(emailNorm, passTrim).then((respuesta) => {
        if (respuesta.ok && respuesta.data?.token) {
          persistirSesionUsuario(respuesta.data.usuario ?? sesionNormalizada, respuesta.data.token);
        }
      });

      return {
        exito: true,
        mensaje: 'Sesión iniciada.',
        tipo: sesionNormalizada.tipo,
        usuario: sesionNormalizada,
      };
    },
    [usuarios]
  );

  const register = useCallback(async (datos: RegistroUsuarioInput) => {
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

    // El registro público en la tienda es exclusivamente para Clientes compradores
    const nuevoUsuario = normalizarUsuario({
      run: rutLimpio,
      rut: formatearRut(datos.rut),
      nombre: datos.nombre,
      apellidos: datos.apellidos || '',
      correo: emailNorm,
      password: datos.password,
      telefono: datos.telefono || '',
      fechaNacimiento: datos.fechaNacimiento || '',
      tipo: 'Cliente',
      region: datos.region,
      comuna: datos.comuna,
      direccion: datos.direccion || '',
    });

    // Con microservicios activos, creamos SIEMPRE la cuenta en el servidor y esperamos la
    // respuesta: así el login posterior funciona (y no quedan cuentas "fantasma" en local).
    if (MICROSERVICES_CONFIG.habilitado) {
      const remoto = await guardarUsuarioMicroservicio(nuevoUsuario, false);
      // 409 = ya existe en el backend (cuenta previa válida) -> se permite continuar.
      if (!remoto.ok && remoto.status !== 409) {
        return {
          exito: false,
          campo: 'correo',
          mensaje:
            remoto.mensaje ??
            'No pudimos crear tu cuenta en el servidor. Verifica tu conexión e inténtalo de nuevo.',
        };
      }
    }

    const nuevaLista = persistirUsuarios([...listaActual, nuevoUsuario]);
    setUsuarios(nuevaLista);

    // El registro NO inicia sesión automáticamente: el usuario debe loguearse manualmente.
    return {
      exito: true,
      mensaje: '¡Cuenta creada! Ahora inicia sesión para continuar.',
      tipo: nuevoUsuario.tipo,
      usuario: nuevoUsuario,
    };
  }, []);

  const logout = useCallback(() => {
    const token = obtenerTokenAcceso();
    if (token && MICROSERVICES_CONFIG.habilitado) {
      // Revoca el jti en el backend (best-effort) antes de descartar el token.
      void cerrarSesionMicroservicio(token);
    }
    setUser(null);
    limpiarSesionUsuario();
    limpiarTokenAcceso();
  }, []);

  const guardarUsuarioAdmin = useCallback(
    (
      usuario: Usuario,
      enEdicion: boolean,
      correoOriginal?: string,
      opciones?: { activarSesion?: boolean }
    ): ResultadoGuardarUsuarioAdmin => {
      // Validación de seguridad: solo el Super-Admin puede crear o modificar roles administrativos
      if (!user || user.tipo !== 'SuperAdmin') {
        return {
          exito: false,
          mensaje: 'Acceso denegado: solo el super-admin puede crear o modificar roles administrativos.',
        };
      }

      // El Super-Admin solo gestiona roles administrativos (Administrador / Vendedor / SuperAdmin), no Clientes
      const rolObjetivo: TipoUsuario =
        usuario.tipo === 'Cliente' ? 'Vendedor' : usuario.tipo;

      const listaActual = obtenerUsuariosAlmacenados();
      const usuarioNorm = normalizarUsuario({ ...usuario, tipo: rolObjetivo });
      const emailNorm = usuarioNorm.correo;
      const originalNorm = correoOriginal?.trim().toLowerCase();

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
          mensaje: 'El correo ya está asignado a otro miembro del sistema.',
        };
      }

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

      const etiqueta = ETIQUETA_ROL[usuarioGuardado.tipo];

      return {
        exito: true,
        mensaje: enEdicion
          ? `Rol ${etiqueta} (${usuarioGuardado.nombre}) actualizado con éxito.`
          : `Personal con rol ${etiqueta} (${usuarioGuardado.nombre}) registrado con éxito.`,
        usuario: usuarioGuardado,
      };
    },
    [user]
  );

  const eliminarUsuario = useCallback(
    (correo: string) => {
      if (!user || user.tipo !== 'SuperAdmin') return false;
      const emailNorm = correo.trim().toLowerCase();
      if (emailNorm === 'superadmin@duoc.cl') {
        return false;
      }

      const listaActual = obtenerUsuariosAlmacenados();
      const filtrados = listaActual.filter(
        (item) => item.correo.trim().toLowerCase() !== emailNorm
      );

      const persistidos = persistirUsuarios(filtrados);
      setUsuarios(persistidos);

      void eliminarUsuarioMicroservicio(emailNorm);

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
      mensaje: `Sesión cambiada a ${sesion.nombre} (${ETIQUETA_ROL[sesion.tipo]}).`,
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
