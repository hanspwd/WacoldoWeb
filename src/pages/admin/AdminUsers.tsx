import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { TipoUsuario, Usuario } from '@/types';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable } from '@/components/ui/DataTable';
import type { DataColumn } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { TextInput } from '@/components/ui/Field';
import { usePageTitle } from '@/hooks/usePageTitle';

type FiltroRol = 'Todos' | 'Staff' | TipoUsuario;

export const AdminUsers = () => {
  const { user, usuarios, personalAdministrativo, eliminarUsuario, cambiarSesionUsuario } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<FiltroRol>('Todos');
  const [pendiente, setPendiente] = useState<Usuario | null>(null);

  usePageTitle('Usuarios · Admin');

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return usuarios.filter((usuario) => {
      const cumpleRol =
        filtroRol === 'Todos'
          ? true
          : filtroRol === 'Staff'
            ? usuario.tipo === 'Administrador' || usuario.tipo === 'Vendedor'
            : usuario.tipo === filtroRol;

      if (!cumpleRol) return false;
      if (!termino) return true;

      return (
        usuario.nombre.toLowerCase().includes(termino) ||
        (usuario.apellidos ?? '').toLowerCase().includes(termino) ||
        usuario.correo.toLowerCase().includes(termino) ||
        usuario.tipo.toLowerCase().includes(termino) ||
        (usuario.rut || usuario.run).toLowerCase().includes(termino)
      );
    });
  }, [busqueda, filtroRol, usuarios]);

  const handleProbarCuenta = (objetivo: Usuario) => {
    const resultado = cambiarSesionUsuario(objetivo.correo);
    if (!resultado.exito) {
      showToast(resultado.mensaje, 'danger');
      return;
    }
    showToast(resultado.mensaje, 'info');
    if (objetivo.tipo === 'Cliente') {
      navigate('/');
    } else {
      navigate('/admin');
    }
  };

  const columnas: Array<DataColumn<Usuario>> = [
    {
      key: 'rut',
      header: 'RUN / RUT',
      render: (usuario) => <strong>{usuario.rut || usuario.run}</strong>,
    },
    {
      key: 'nombre',
      header: 'Usuario',
      render: (usuario) => {
        const esActual = user?.correo.toLowerCase() === usuario.correo.toLowerCase();
        return (
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span>{`${usuario.nombre} ${usuario.apellidos || ''}`.trim()}</span>
              {esActual && <Badge tone="success">Sesión activa</Badge>}
            </div>
            <span className="text-secondary small">{usuario.correo}</span>
          </div>
        );
      },
    },
    {
      key: 'tipo',
      header: 'Rol',
      render: (usuario) => (
        <Badge
          tone={
            usuario.tipo === 'Administrador'
              ? 'primary'
              : usuario.tipo === 'Vendedor'
                ? 'accent'
                : 'neutral'
          }
        >
          {usuario.tipo}
        </Badge>
      ),
    },
    {
      key: 'ubicacion',
      header: 'Ubicación',
      render: (usuario) => `${usuario.comuna}, ${usuario.region}`,
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (usuario) => {
        const esActual = user?.correo.toLowerCase() === usuario.correo.toLowerCase();
        return (
          <ActionBar
            wrap={false}
            nodes={[
              ...(!esActual
                ? [
                    {
                      keyId: 'probar',
                      label: 'Usar cuenta',
                      variant: 'outline' as const,
                      size: 'sm' as const,
                      icon: 'user' as const,
                      onClick: () => handleProbarCuenta(usuario),
                    },
                  ]
                : []),
              {
                keyId: 'editar',
                label: 'Editar',
                to: `/admin/usuario-form?correo=${encodeURIComponent(usuario.correo)}`,
                variant: 'soft',
                size: 'sm',
                icon: 'edit',
              },
              {
                keyId: 'eliminar',
                label: 'Eliminar',
                variant: 'danger',
                size: 'sm',
                icon: 'trash',
                onClick: () => setPendiente(usuario),
              },
            ]}
          />
        );
      },
    },
  ];

  const handleEliminar = () => {
    if (!pendiente) return;
    eliminarUsuario(pendiente.correo);
    showToast(`Usuario "${pendiente.nombre}" eliminado.`, 'info');
    setPendiente(null);
  };

  const filtrosDisponibles: Array<{ id: FiltroRol; label: string; count: number }> = [
    { id: 'Todos', label: 'Todos', count: usuarios.length },
    { id: 'Staff', label: 'Personal Administrativo', count: personalAdministrativo.length },
    {
      id: 'Administrador',
      label: 'Administradores',
      count: usuarios.filter((u) => u.tipo === 'Administrador').length,
    },
    {
      id: 'Vendedor',
      label: 'Vendedores',
      count: usuarios.filter((u) => u.tipo === 'Vendedor').length,
    },
    {
      id: 'Cliente',
      label: 'Clientes',
      count: usuarios.filter((u) => u.tipo === 'Cliente').length,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Usuarios"
        title="Gestión de usuarios y personal"
        description="Administra de forma reactiva las cuentas de administradores, vendedores y clientes."
        actions={[
          {
            keyId: 'nuevo-staff',
            label: 'Nuevo personal admin',
            to: '/admin/usuario-form?tipo=Administrador',
            variant: 'primary',
            icon: 'plus',
          },
          {
            keyId: 'nuevo-cliente',
            label: 'Nuevo cliente',
            to: '/admin/usuario-form?tipo=Cliente',
            variant: 'outline',
            icon: 'user',
          },
        ]}
      />

      <Card>
        <div className="card-body">
          <div className="d-flex flex-wrap gap-2 mb-3">
            {filtrosDisponibles.map((item) => (
              <Button
                key={item.id}
                type="button"
                size="sm"
                variant={filtroRol === item.id ? 'primary' : 'soft'}
                onClick={() => setFiltroRol(item.id)}
              >
                {item.label} ({item.count})
              </Button>
            ))}
          </div>

          <div className="table-toolbar">
            <div className="table-toolbar__search">
              <TextInput
                id="buscar-usuarios"
                name="buscar-usuarios"
                type="search"
                placeholder="Buscar por RUN, nombre, correo o rol"
                value={busqueda}
                icon="search"
                onChange={(event) => setBusqueda(event.target.value)}
              />
            </div>
            <span className="text-secondary">{filtrados.length} cuentas mostradas</span>
          </div>

          <DataTable
            columns={columnas}
            rows={filtrados}
            getRowKey={(usuario) => usuario.correo}
            emptyMessage="No se encontraron usuarios con ese criterio."
            caption="Listado de usuarios"
          />
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendiente)}
        title="Eliminar usuario"
        description={
          pendiente
            ? `¿Seguro que deseas eliminar la cuenta de ${pendiente.nombre} (${pendiente.correo})? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar usuario"
        onConfirm={handleEliminar}
        onCancel={() => setPendiente(null)}
      />
    </>
  );
};
