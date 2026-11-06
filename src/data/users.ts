import type { TipoUsuario, Usuario } from '@/types';

export const TIPOS_USUARIO: TipoUsuario[] = [
  'SuperAdmin',
  'Administrador',
  'Vendedor',
  'Cliente',
];

/**
 * Roles administrativos gestionables exclusivamente por el Super-Admin.
 * El Super-Admin administra personal del sistema (Administradores y Vendedores),
 * no cuentas de clientes para compras.
 */
export const ROLES_PERSONAL_ADMIN: TipoUsuario[] = ['Administrador', 'Vendedor'];

export const ETIQUETA_ROL: Record<TipoUsuario, string> = {
  SuperAdmin: 'super-admin',
  Administrador: 'Administrador',
  Vendedor: 'Vendedor',
  Cliente: 'Cliente',
};

export const usuariosIniciales: Usuario[] = [
  {
    run: '999999999',
    rut: '99.999.999-9',
    nombre: 'Super-Admin',
    apellidos: 'Root Sistema',
    correo: 'superadmin@duoc.cl',
    password: 'super123',
    telefono: '999999999',
    fechaNacimiento: '',
    tipo: 'SuperAdmin',
    region: 'Metropolitana de Santiago',
    comuna: 'Santiago',
    direccion: 'Casa matriz · Control Central',
  },
  {
    run: '111111111',
    rut: '11.111.111-1',
    nombre: 'Admin',
    apellidos: 'Tienda',
    correo: 'admin@duoc.cl',
    password: 'admin123',
    telefono: '',
    fechaNacimiento: '',
    tipo: 'Administrador',
    region: 'Metropolitana de Santiago',
    comuna: 'Santiago',
    direccion: 'Casa matriz',
  },
  {
    run: '222222222',
    rut: '22.222.222-2',
    nombre: 'Vendedor',
    apellidos: 'Tienda',
    correo: 'vendedor@duoc.cl',
    password: 'vende123',
    telefono: '',
    fechaNacimiento: '',
    tipo: 'Vendedor',
    region: 'Metropolitana de Santiago',
    comuna: 'Santiago',
    direccion: 'Casa matriz',
  },
];
