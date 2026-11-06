import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ETIQUETA_ROL } from '@/data';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Usuario } from '@/types';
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

type FiltroStaff = 'Todos' | 'SuperAdmin' | 'Administrador' | 'Vendedor';

export const AdminUsers = () => {
  const { user, personalAdministrativo, eliminarUsuario, cambiarSesionUsuario } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<FiltroStaff>('Todos');
  const [pendiente, setPendiente] = useState<Usuario | null>(null);

  usePageTitle('Roles y Personal · super-admin');

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return personalAdministrativo.filter((miembro) => {
      const cumpleRol = filtroRol === 'Todos' ? true : miembro.tipo === filtroRol;
      if (!cumpleRol) return false;
      if (!termino) return true;

      return (
        miembro.nombre.toLowerCase().includes(termino) ||
        (miembro.apellidos ?? '').toLowerCase().includes(termino) ||
        miembro.correo.toLowerCase().includes(termino) ||
        ETIQUETA_ROL[miembro.tipo].toLowerCase().includes(termino) ||
        (miembro.rut || miembro.run).toLowerCase().includes(termino)
      );
    });
  }, [busqueda, filtroRol, personalAdministrativo]);

  const handleProbarCuenta = (objetivo: Usuario) => {
    const resultado = cambiarSesionUsuario(objetivo.correo);
    if (!resultado.exito) {
      showToast(resultado.mensaje, 'danger');
      return;
    }
    showToast(resultado.mensaje, 'info');
    navigate('/admin');
  };

  const columnas: Array<DataColumn<Usuario>> = [
    {
      key: 'rut',
      header: 'RUN / RUT',
      render: (usuario) => <strong>{usuario.rut || usuario.run}</strong>,
    },
    {
      key: 'nombre',
      header: 'Funcionario',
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
      header: 'Rol Administrativo',
      render: (usuario) => (
        <Badge
          tone={
            usuario.tipo === 'SuperAdmin'
              ? 'danger'
              : usuario.tipo === 'Administrador'
                ? 'primary'
                : 'accent'
          }
        >
          {ETIQUETA_ROL[usuario.tipo]}
        </Badge>
      ),
    },
    {
      key: 'ubicacion',
      header: 'Sede / Ubicación',
      render: (usuario) => `${usuario.comuna}, ${usuario.region}`,
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (usuario) => {
        const esActual = user?.correo.toLowerCase() === usuario.correo.toLowerCase();
        const esSuperRoot = usuario.correo.toLowerCase() === 'superadmin@duoc.cl';
        return (
          <ActionBar
            wrap={false}
            nodes={[
              ...(!esActual
                ? [
                    {
                      keyId: 'probar',
                      label: 'Probar rol',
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
              ...(!esSuperRoot
                ? [
                    {
                      keyId: 'eliminar',
                      label: 'Revocar',
                      variant: 'danger' as const,
                      size: 'sm' as const,
                      icon: 'trash' as const,
                      onClick: () => setPendiente(usuario),
                    },
                  ]
                : []),
            ]}
          />
        );
      },
    },
  ];

  const handleEliminar = () => {
    if (!pendiente) return;
    eliminarUsuario(pendiente.correo);
    showToast(`Rol administrativo de "${pendiente.nombre}" revocado.`, 'info');
    setPendiente(null);
  };

  const filtrosDisponibles: Array<{ id: FiltroStaff; label: string; count: number }> = [
    { id: 'Todos', label: 'Todo el Personal', count: personalAdministrativo.length },
    {
      id: 'SuperAdmin',
      label: 'super-admin',
      count: personalAdministrativo.filter((u) => u.tipo === 'SuperAdmin').length,
    },
    {
      id: 'Administrador',
      label: 'Administradores',
      count: personalAdministrativo.filter((u) => u.tipo === 'Administrador').length,
    },
    {
      id: 'Vendedor',
      label: 'Vendedores',
      count: personalAdministrativo.filter((u) => u.tipo === 'Vendedor').length,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Módulo exclusivo · super-admin"
        title="Administración de Administradores y Vendedores"
        description="Como super-admin eres el único autorizado para crear, modificar o revocar roles de Administradores y Vendedores."
        actions={[
          {
            keyId: 'nuevo-admin',
            label: 'Nuevo Administrador',
            to: '/admin/usuario-form?tipo=Administrador',
            variant: 'primary',
            icon: 'plus',
          },
          {
            keyId: 'nuevo-vendedor',
            label: 'Nuevo Vendedor',
            to: '/admin/usuario-form?tipo=Vendedor',
            variant: 'outline',
            icon: 'users',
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
                placeholder="Buscar personal por RUN, nombre, correo o rol"
                value={busqueda}
                icon="search"
                onChange={(event) => setBusqueda(event.target.value)}
              />
            </div>
            <span className="text-secondary">{filtrados.length} funcionarios</span>
          </div>

          <DataTable
            columns={columnas}
            rows={filtrados}
            getRowKey={(usuario) => usuario.correo}
            emptyMessage="No se encontró personal administrativo con ese criterio."
            caption="Nómina de personal administrativo (super-admin, Administradores y Vendedores)"
          />
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendiente)}
        title="Revocar rol administrativo"
        description={
          pendiente
            ? `¿Seguro que deseas eliminar la cuenta administrativa de ${pendiente.nombre} (${pendiente.correo})? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Revocar acceso"
        onConfirm={handleEliminar}
        onCancel={() => setPendiente(null)}
      />
    </>
  );
};
