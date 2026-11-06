import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { TipoUsuario, Usuario } from '@/types';
import { ETIQUETA_ROL, ROLES_PERSONAL_ADMIN } from '@/data';
import {
  autocompletarRutValido,
  formatearRut,
  limpiarRut,
  validarConfirmacionContrasena,
  validarContrasena,
  validarCorreo,
  validarLargo,
  validarNombreUsuario,
  validarRut,
  validarTelefono,
} from '@/utils/validaciones';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormActions } from '@/components/forms/FormActions';
import { FormCol, FormGrid } from '@/components/forms/FormGrid';
import { FormSection } from '@/components/forms/FormSection';
import { RegionComunaFields } from '@/components/forms/RegionComunaFields';
import { useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';

interface UserFormValues {
  run: string;
  nombre: string;
  apellidos: string;
  correo: string;
  password: string;
  confirmar: string;
  telefono: string;
  fechaNacimiento: string;
  tipo: string;
  region: string;
  comuna: string;
  direccion: string;
  [key: string]: string;
}

const DESCRIPCION_ROL: Record<TipoUsuario, string> = {
  SuperAdmin:
    'Administrador de administradores (super-admin): único rol con control de creación de roles administrativos y vista interna completa del sistema.',
  Administrador:
    'Administrador operativo: acceso al Dashboard de gestión y control completo del catálogo e inventario de productos.',
  Vendedor:
    'Personal comercial: acceso al Dashboard operativo y consulta/gestión de productos e inventario.',
  Cliente: 'Cuenta de cliente de la tienda pública.',
};

export const AdminUserForm = () => {
  const { usuarios, guardarUsuarioAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activarSesionAlGuardar, setActivarSesionAlGuardar] = useState(false);

  const correoParam = searchParams.get('correo');
  const tipoParam = searchParams.get('tipo') as TipoUsuario | null;
  const enEdicion = Boolean(correoParam);

  const tipoInicial: TipoUsuario =
    tipoParam && ROLES_PERSONAL_ADMIN.includes(tipoParam) ? tipoParam : 'Administrador';

  const usuarioOriginal = useMemo(
    () =>
      correoParam
        ? usuarios.find(
            (usuario) =>
              usuario.correo.trim().toLowerCase() === correoParam.trim().toLowerCase() &&
              usuario.tipo !== 'Cliente'
          ) ?? null
        : null,
    [correoParam, usuarios]
  );

  usePageTitle(enEdicion ? 'Editar rol administrativo' : 'Nuevo rol administrativo');

  const opcionesRol = useMemo<TipoUsuario[]>(() => {
    if (enEdicion && usuarioOriginal?.tipo === 'SuperAdmin') {
      return ['SuperAdmin', ...ROLES_PERSONAL_ADMIN];
    }
    return ROLES_PERSONAL_ADMIN;
  }, [enEdicion, usuarioOriginal]);

  const valoresBase = useMemo<UserFormValues>(
    () => ({
      run: usuarioOriginal ? usuarioOriginal.rut || usuarioOriginal.run : '',
      nombre: usuarioOriginal?.nombre ?? '',
      apellidos: usuarioOriginal?.apellidos ?? '',
      correo: usuarioOriginal?.correo ?? '',
      password: '',
      confirmar: '',
      telefono: usuarioOriginal?.telefono ?? '',
      fechaNacimiento: usuarioOriginal?.fechaNacimiento ?? '',
      tipo: usuarioOriginal?.tipo ?? tipoInicial,
      region: usuarioOriginal?.region || 'Metropolitana de Santiago',
      comuna: usuarioOriginal?.comuna || 'Santiago',
      direccion: usuarioOriginal?.direccion || 'Casa matriz',
    }),
    [tipoInicial, usuarioOriginal]
  );

  const { values, errors, setValue, setErrors, reset, validateAll, validateField } =
    useForm<UserFormValues>(valoresBase, {
      validate: (current) => {
        const nextErrors: Partial<Record<keyof UserFormValues, string>> = {};

        const run = validarRut(current.run);
        if (!run.valido) {
          nextErrors.run = run.mensaje;
        } else {
          const rutLimpio = limpiarRut(current.run);
          const originalEmail = usuarioOriginal?.correo.trim().toLowerCase();
          const duplicadoRut = usuarios.some((item) => {
            if (enEdicion && originalEmail && item.correo.trim().toLowerCase() === originalEmail) {
              return false;
            }
            return limpiarRut(item.rut || item.run) === rutLimpio;
          });
          if (duplicadoRut) {
            nextErrors.run = 'Este RUN / RUT ya pertenece a otro usuario registrado.';
          }
        }

        const nombre = validarNombreUsuario(current.nombre);
        if (!nombre.valido) nextErrors.nombre = nombre.mensaje;

        if (current.apellidos.trim() !== '') {
          const apellidos = validarLargo(current.apellidos, null, 100, 'Apellidos');
          if (!apellidos.valido) nextErrors.apellidos = apellidos.mensaje;
        }

        const correo = validarCorreo(current.correo);
        if (!correo.valido) {
          nextErrors.correo = correo.mensaje;
        } else {
          const correoNorm = current.correo.trim().toLowerCase();
          const originalNorm = usuarioOriginal?.correo.trim().toLowerCase();
          const existeCorreo = usuarios.some((item) => {
            const itemNorm = item.correo.trim().toLowerCase();
            if (enEdicion && originalNorm && itemNorm === originalNorm) return false;
            return itemNorm === correoNorm;
          });
          if (existeCorreo) {
            nextErrors.correo = 'El correo ya está registrado.';
          }
        }

        if (!enEdicion || current.password !== '' || current.confirmar !== '') {
          const password = validarContrasena(current.password);
          if (!password.valido) nextErrors.password = password.mensaje;

          const confirmacion = validarConfirmacionContrasena(current.password, current.confirmar);
          if (!confirmacion.valido) nextErrors.confirmar = confirmacion.mensaje;
        }

        const telefono = validarTelefono(current.telefono);
        if (!telefono.valido) nextErrors.telefono = telefono.mensaje;

        if (current.fechaNacimiento !== '') {
          const hoy = new Date();
          hoy.setHours(0, 0, 0, 0);
          if (new Date(`${current.fechaNacimiento}T00:00:00`) > hoy) {
            nextErrors.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.';
          }
        }

        if (current.direccion.trim() !== '') {
          const direccion = validarLargo(current.direccion, null, 300, 'Dirección');
          if (!direccion.valido) nextErrors.direccion = direccion.mensaje;
        }

        if (!current.region) nextErrors.region = 'Debes seleccionar una región.';
        if (!current.comuna) nextErrors.comuna = 'Debes seleccionar una comuna.';

        return nextErrors;
      },
    });

  useEffect(() => {
    reset(valoresBase);
  }, [reset, valoresBase]);

  const handleRutBlur = () => {
    if (values.run.trim() && validarRut(values.run).valido) {
      const formateado = formatearRut(values.run);
      setValue('run', formateado);
      validateField('run', formateado);
      return;
    }
    validateField('run');
  };

  const handleAutocompletarRut = () => {
    let rutGenerado = autocompletarRutValido(values.run);
    let intentos = 0;
    while (
      intentos < 10 &&
      usuarios.some((u) => limpiarRut(u.rut || u.run) === limpiarRut(rutGenerado))
    ) {
      rutGenerado = autocompletarRutValido('');
      intentos++;
    }
    setValue('run', rutGenerado);
    validateField('run', rutGenerado);
    showToast(`RUT válido asignado: ${rutGenerado}`, 'info');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validateAll()) {
      showToast('Por favor revisa los campos marcados en rojo antes de guardar.', 'danger');
      return;
    }

    const rutFormateado = formatearRut(values.run);
    const runLimpio = limpiarRut(values.run);
    const rolSeleccionado: TipoUsuario =
      values.tipo === 'SuperAdmin' ||
      values.tipo === 'Administrador' ||
      values.tipo === 'Vendedor'
        ? values.tipo
        : 'Administrador';

    const payload: Usuario = {
      run: runLimpio,
      rut: rutFormateado,
      nombre: values.nombre.trim(),
      apellidos: values.apellidos.trim(),
      correo: values.correo.trim().toLowerCase(),
      password: values.password !== '' ? values.password : usuarioOriginal?.password ?? '',
      telefono: values.telefono.trim(),
      fechaNacimiento: values.fechaNacimiento,
      tipo: rolSeleccionado,
      region: values.region,
      comuna: values.comuna,
      direccion: values.direccion.trim() || 'Casa matriz',
    };

    const resultado = guardarUsuarioAdmin(payload, enEdicion, correoParam || undefined, {
      activarSesion: activarSesionAlGuardar,
    });

    if (!resultado.exito) {
      const campoError = resultado.campo ?? 'correo';
      setErrors((prev) => ({ ...prev, [campoError]: resultado.mensaje }));
      showToast(resultado.mensaje, 'danger');
      return;
    }

    showToast(resultado.mensaje);
    navigate('/admin/usuarios');
  };

  if (enEdicion && !usuarioOriginal) {
    return (
      <EmptyState
        icon="search"
        title="Miembro administrativo no encontrado"
        description="El correo indicado no corresponde a ningún Administrador o Vendedor registrado."
        action={
          <ActionBar
            nodes={[
              {
                keyId: 'volver',
                label: 'Volver a roles y personal',
                to: '/admin/usuarios',
                variant: 'primary',
                icon: 'arrow-left',
              },
            ]}
          />
        }
      />
    );
  }

  const tipoSeleccionado: TipoUsuario =
    values.tipo === 'SuperAdmin' ||
    values.tipo === 'Administrador' ||
    values.tipo === 'Vendedor'
      ? values.tipo
      : 'Administrador';

  return (
    <>
      <PageHeader
        eyebrow="Control Exclusivo · super-admin"
        title={enEdicion ? 'Editar rol administrativo' : 'Asignar nuevo rol administrativo'}
        description={
          enEdicion
            ? 'Modifica las credenciales o el rol del personal administrativo (Administrador / Vendedor).'
            : 'Como super-admin, aquí puedes dar de alta exclusivamente roles administrativos (Administradores y Vendedores).'
        }
        actions={[
          {
            keyId: 'volver',
            label: 'Volver a roles y personal',
            to: '/admin/usuarios',
            variant: 'outline',
            icon: 'arrow-left',
          },
        ]}
      />

      <Card>
        <div className="card-body">
          <form onSubmit={handleSubmit} noValidate>
            <FormSection
              title="Rol administrativo a otorgar"
              description="Define si este miembro operará como Administrador o como Vendedor."
            >
              <FormGrid>
                <FormCol span={6}>
                  <Field id="tipo" label="Rol del personal" required>
                    <Select
                      id="tipo"
                      name="tipo"
                      value={values.tipo}
                      disabled={enEdicion && usuarioOriginal?.tipo === 'SuperAdmin'}
                      options={opcionesRol.map((tipo) => ({
                        value: tipo,
                        label: ETIQUETA_ROL[tipo],
                      }))}
                      onChange={(event) => setValue('tipo', event.target.value)}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <div className="p-3 rounded-3 border bg-light h-100 d-flex flex-column justify-content-center">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="small text-secondary fw-semibold">Alcance del rol:</span>
                      <Badge
                        tone={
                          tipoSeleccionado === 'SuperAdmin'
                            ? 'danger'
                            : tipoSeleccionado === 'Administrador'
                              ? 'primary'
                              : 'accent'
                        }
                      >
                        {ETIQUETA_ROL[tipoSeleccionado]}
                      </Badge>
                    </div>
                    <p className="small text-secondary mb-0">
                      {DESCRIPCION_ROL[tipoSeleccionado]}
                    </p>
                  </div>
                </FormCol>
              </FormGrid>
            </FormSection>

            <FormSection
              title="Identificación del funcionario"
              description="Datos del miembro del equipo administrativo."
            >
              <FormGrid>
                <FormCol span={6}>
                  <Field
                    id="run"
                    label="RUN / RUT"
                    error={errors.run}
                    hint="Ej: 12.345.678-5 (valida dígito verificador Módulo 11)"
                    required
                  >
                    <div className="d-flex gap-2">
                      <TextInput
                        id="run"
                        name="run"
                        value={values.run}
                        maxLength={12}
                        placeholder="12.345.678-5"
                        invalid={Boolean(errors.run)}
                        onChange={(event) => setValue('run', event.target.value)}
                        onBlur={handleRutBlur}
                      />
                      <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={handleAutocompletarRut}
                        title="Calcula el dígito verificador correcto o genera un RUT válido de prueba"
                      >
                        Autocompletar DV
                      </Button>
                    </div>
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field id="nombre" label="Nombre" error={errors.nombre} required>
                    <TextInput
                      id="nombre"
                      name="nombre"
                      value={values.nombre}
                      maxLength={50}
                      placeholder="Ej: Camila"
                      invalid={Boolean(errors.nombre)}
                      onChange={(event) => setValue('nombre', event.target.value)}
                      onBlur={() => validateField('nombre')}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field
                    id="apellidos"
                    label="Apellidos"
                    error={errors.apellidos}
                    hint="Opcional."
                  >
                    <TextInput
                      id="apellidos"
                      name="apellidos"
                      value={values.apellidos}
                      maxLength={100}
                      placeholder="Ej: Soto Rojas"
                      invalid={Boolean(errors.apellidos)}
                      onChange={(event) => setValue('apellidos', event.target.value)}
                      onBlur={() => validateField('apellidos')}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field
                    id="telefono"
                    label="Teléfono"
                    error={errors.telefono}
                    hint="Opcional. Entre 8 y 15 dígitos numéricos."
                  >
                    <TextInput
                      id="telefono"
                      name="telefono"
                      type="tel"
                      value={values.telefono}
                      maxLength={15}
                      placeholder="987654321"
                      invalid={Boolean(errors.telefono)}
                      onChange={(event) => setValue('telefono', event.target.value)}
                      onBlur={() => validateField('telefono')}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field
                    id="fecha-nacimiento"
                    label="Fecha de nacimiento"
                    error={errors.fechaNacimiento}
                    hint="Opcional."
                  >
                    <TextInput
                      id="fecha-nacimiento"
                      name="fechaNacimiento"
                      type="date"
                      value={values.fechaNacimiento}
                      invalid={Boolean(errors.fechaNacimiento)}
                      onChange={(event) => setValue('fechaNacimiento', event.target.value)}
                      onBlur={() => validateField('fechaNacimiento')}
                    />
                  </Field>
                </FormCol>
              </FormGrid>
            </FormSection>

            <FormSection
              title="Credenciales corporativas"
              description="Correo y contraseña con los que ingresará al panel administrativo."
            >
              <FormGrid>
                <FormCol span={12}>
                  <Field
                    id="correo"
                    label="Correo electrónico"
                    error={errors.correo}
                    hint="Dominios permitidos: @duoc.cl, @profesor.duoc.cl y @gmail.com"
                    required
                  >
                    <TextInput
                      id="correo"
                      name="correo"
                      type="email"
                      value={values.correo}
                      maxLength={100}
                      disabled={enEdicion && usuarioOriginal?.correo === 'superadmin@duoc.cl'}
                      placeholder="admin.sucursal@duoc.cl"
                      invalid={Boolean(errors.correo)}
                      onChange={(event) => setValue('correo', event.target.value)}
                      onBlur={() => validateField('correo')}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field
                    id="password"
                    label={enEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                    error={errors.password}
                    hint="Entre 4 y 10 caracteres."
                    required={!enEdicion}
                  >
                    <TextInput
                      id="password"
                      name="password"
                      type="password"
                      value={values.password}
                      maxLength={10}
                      placeholder="4 a 10 caracteres"
                      invalid={Boolean(errors.password)}
                      autoComplete="new-password"
                      onChange={(event) => setValue('password', event.target.value)}
                      onBlur={() => validateField('password')}
                    />
                  </Field>
                </FormCol>

                <FormCol span={6}>
                  <Field
                    id="confirmar"
                    label="Confirmar contraseña"
                    error={errors.confirmar}
                    hint="Repite la contraseña ingresada."
                    required={!enEdicion}
                  >
                    <TextInput
                      id="confirmar"
                      name="confirmar"
                      type="password"
                      value={values.confirmar}
                      maxLength={10}
                      placeholder="Repite la contraseña"
                      invalid={Boolean(errors.confirmar)}
                      autoComplete="new-password"
                      onChange={(event) => setValue('confirmar', event.target.value)}
                      onBlur={() => validateField('confirmar')}
                    />
                  </Field>
                </FormCol>
              </FormGrid>
            </FormSection>

            <FormSection title="Sede / Ubicación" description="Sucursal o dirección asignada.">
              <FormGrid>
                <RegionComunaFields
                  region={values.region}
                  comuna={values.comuna}
                  regionError={errors.region}
                  comunaError={errors.comuna}
                  onRegionChange={(value) => {
                    setValue('region', value);
                    setValue('comuna', '');
                  }}
                  onComunaChange={(value) => setValue('comuna', value)}
                  onRegionBlur={() => validateField('region')}
                  onComunaBlur={() => validateField('comuna')}
                />

                <FormCol span={12}>
                  <Field
                    id="direccion"
                    label="Sucursal / Dirección"
                    error={errors.direccion}
                    hint="Por defecto: Casa matriz."
                  >
                    <TextInput
                      id="direccion"
                      name="direccion"
                      value={values.direccion}
                      maxLength={300}
                      placeholder="Casa matriz"
                      invalid={Boolean(errors.direccion)}
                      onChange={(event) => setValue('direccion', event.target.value)}
                      onBlur={() => validateField('direccion')}
                    />
                  </Field>
                </FormCol>
              </FormGrid>

              {!enEdicion && (
                <div className="form-check mt-3">
                  <input
                    id="activar-sesion-guardar"
                    type="checkbox"
                    className="form-check-input"
                    checked={activarSesionAlGuardar}
                    onChange={(event) => setActivarSesionAlGuardar(event.target.checked)}
                  />
                  <label htmlFor="activar-sesion-guardar" className="form-check-label small">
                    Cambiar inmediatamente a la sesión de este {ETIQUETA_ROL[tipoSeleccionado]} al
                    guardar (para verificar sus permisos en vivo).
                  </label>
                </div>
              )}
            </FormSection>

            <FormActions
              submitLabel={
                enEdicion ? 'Guardar cambios' : `Registrar ${ETIQUETA_ROL[tipoSeleccionado]}`
              }
              cancelTo="/admin/usuarios"
              cancelLabel="Volver"
            />
          </form>
        </div>
      </Card>
    </>
  );
};
