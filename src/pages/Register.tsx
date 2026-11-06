import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { TIPOS_USUARIO } from '@/data';
import type { TipoUsuario } from '@/types';
import {
  autocompletarRutValido,
  formatearRut,
  limpiarRut,
  validarConfirmacionContrasena,
  validarContrasena,
  validarCorreo,
  validarLargo,
  validarRequerido,
  validarRut,
  validarTelefono,
} from '@/utils/validaciones';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { FormActions } from '@/components/forms/FormActions';
import { FormCol, FormGrid } from '@/components/forms/FormGrid';
import { FormSection } from '@/components/forms/FormSection';
import { RegionComunaFields } from '@/components/forms/RegionComunaFields';
import { useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';

interface RegisterValues {
  rut: string;
  nombre: string;
  apellidos: string;
  correo: string;
  password: string;
  confirmar: string;
  telefono: string;
  tipo: string;
  region: string;
  comuna: string;
  direccion: string;
  [key: string]: string;
}

export const Register = () => {
  const { register, usuarios } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  usePageTitle('Crear cuenta');

  const { values, errors, setValue, setErrors, validateAll, validateField } =
    useForm<RegisterValues>(
      {
        rut: '',
        nombre: '',
        apellidos: '',
        correo: '',
        password: '',
        confirmar: '',
        telefono: '',
        tipo: 'Cliente',
        region: 'Metropolitana de Santiago',
        comuna: 'Santiago',
        direccion: '',
      },
      {
        validate: (current) => {
          const nextErrors: Partial<Record<keyof RegisterValues, string>> = {};

          const rut = validarRut(current.rut);
          if (!rut.valido) nextErrors.rut = rut.mensaje;

          let nombre = validarRequerido(current.nombre, 'Nombre');
          if (nombre.valido) nombre = validarLargo(current.nombre, null, 100, 'Nombre');
          if (!nombre.valido) nextErrors.nombre = nombre.mensaje;

          if (current.apellidos.trim() !== '') {
            const apellidos = validarLargo(current.apellidos, null, 100, 'Apellidos');
            if (!apellidos.valido) nextErrors.apellidos = apellidos.mensaje;
          }

          const correo = validarCorreo(current.correo);
          if (!correo.valido) nextErrors.correo = correo.mensaje;

          const password = validarContrasena(current.password);
          if (!password.valido) nextErrors.password = password.mensaje;

          const confirmacion = validarConfirmacionContrasena(
            current.password,
            current.confirmar
          );
          if (!confirmacion.valido) nextErrors.confirmar = confirmacion.mensaje;

          const telefono = validarTelefono(current.telefono);
          if (!telefono.valido) nextErrors.telefono = telefono.mensaje;

          if (!current.region) nextErrors.region = 'Debes seleccionar una región.';
          if (!current.comuna) nextErrors.comuna = 'Debes seleccionar una comuna.';

          if (current.direccion.trim() !== '') {
            const direccion = validarLargo(current.direccion, null, 300, 'Dirección');
            if (!direccion.valido) nextErrors.direccion = direccion.mensaje;
          }

          return nextErrors;
        },
      }
    );

  const handleRutBlur = () => {
    if (values.rut.trim() && validarRut(values.rut).valido) {
      const formateado = formatearRut(values.rut);
      setValue('rut', formateado);
      validateField('rut', formateado);
      return;
    }
    validateField('rut');
  };

  const handleAutocompletarRut = () => {
    let sugerido = autocompletarRutValido(values.rut);
    let intentos = 0;
    while (
      intentos < 10 &&
      usuarios.some((u) => limpiarRut(u.rut || u.run) === limpiarRut(sugerido))
    ) {
      sugerido = autocompletarRutValido('');
      intentos++;
    }
    setValue('rut', sugerido);
    validateField('rut', sugerido);
    showToast(`RUT válido asignado: ${sugerido}`, 'info');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!validateAll()) {
      showToast('Por favor revisa los campos marcados antes de continuar.', 'danger');
      return;
    }

    const rolSeleccionado = (values.tipo as TipoUsuario) || 'Cliente';

    const resultado = register({
      rut: values.rut,
      nombre: values.nombre,
      apellidos: values.apellidos,
      correo: values.correo,
      password: values.password,
      telefono: values.telefono,
      tipo: rolSeleccionado,
      region: values.region,
      comuna: values.comuna,
      direccion:
        values.direccion.trim() ||
        (rolSeleccionado !== 'Cliente' ? 'Casa matriz' : ''),
    });

    if (!resultado.exito) {
      setErrors((prev) => ({
        ...prev,
        [resultado.campo ?? 'correo']: resultado.mensaje,
      }));
      showToast(resultado.mensaje, 'danger');
      return;
    }

    showToast(resultado.mensaje);
    navigate(
      resultado.tipo === 'Administrador' || resultado.tipo === 'Vendedor' ? '/admin' : '/'
    );
  };

  return (
    <div className="page auth-page">
      <div className="container">
        <div className="row g-4 g-lg-5">
          <div className="col-12 col-lg-4">
            <div className="auth-aside auth-aside--sticky">
              <span className="hero-eyebrow">
                <Icon name="sparkles" size={17} />
                Nuevo en Wacoldo
              </span>
              <h1 className="auth-aside__title">Crea tu cuenta y comienza en minutos.</h1>
              <p className="auth-aside__text">
                Registra cuentas de Cliente o personal administrativo (Vendedor / Administrador)
                con persistencia reactiva inmediata en el sistema.
              </p>
              <ul className="auth-benefits">
                <li>
                  <Icon name="check" size={18} /> Registro reactivo e inicio de sesión inmediato.
                </li>
                <li>
                  <Icon name="shield" size={18} /> Validación chilena de RUT (Módulo 11).
                </li>
                <li>
                  <Icon name="truck" size={18} /> Cobertura de regiones y comunas de Chile.
                </li>
              </ul>
              <ActionBar
                nodes={[
                  {
                    keyId: 'login',
                    label: 'Ya tengo cuenta',
                    to: '/login',
                    variant: 'outline',
                    icon: 'arrow-left',
                  },
                ]}
              />
            </div>
          </div>

          <div className="col-12 col-lg-8">
            <Card className="auth-card auth-card--wide">
              <div className="card-body">
                <p className="page-header__eyebrow">Registro</p>
                <h2 className="auth-card__title">Crea tu cuenta</h2>
                <p className="auth-card__subtitle">
                  Completa los datos para registrar un usuario o personal administrativo.
                </p>

                <form onSubmit={handleSubmit} noValidate>
                  <FormSection
                    title="Datos personales y rol"
                    description="Identificación del usuario y su perfil dentro de la tienda."
                  >
                    <FormGrid>
                      <FormCol span={6}>
                        <Field
                          id="rut"
                          label="RUT"
                          error={errors.rut}
                          hint="Ej: 12.345.678-5"
                          required
                        >
                          <div className="d-flex gap-2">
                            <TextInput
                              id="rut"
                              name="rut"
                              value={values.rut}
                              maxLength={12}
                              placeholder="12.345.678-5"
                              invalid={Boolean(errors.rut)}
                              autoComplete="off"
                              onChange={(event) => setValue('rut', event.target.value)}
                              onBlur={handleRutBlur}
                            />
                            <Button
                              type="button"
                              variant="soft"
                              size="sm"
                              onClick={handleAutocompletarRut}
                              title="Calcula el dígito verificador o genera un RUT válido"
                            >
                              DV válido
                            </Button>
                          </div>
                        </Field>
                      </FormCol>

                      <FormCol span={6}>
                        <Field
                          id="tipo"
                          label="Tipo de cuenta / Rol"
                          hint="Selecciona Administrador o Vendedor para personal administrativo."
                        >
                          <Select
                            id="tipo"
                            name="tipo"
                            value={values.tipo}
                            options={TIPOS_USUARIO.map((tipo) => ({
                              value: tipo,
                              label:
                                tipo === 'Cliente'
                                  ? 'Cliente (Tienda pública)'
                                  : `${tipo} (Personal Administrativo)`,
                            }))}
                            onChange={(event) => setValue('tipo', event.target.value)}
                          />
                        </Field>
                      </FormCol>

                      <FormCol span={6}>
                        <Field id="nombre" label="Nombre" error={errors.nombre} required>
                          <TextInput
                            id="nombre"
                            name="nombre"
                            value={values.nombre}
                            maxLength={100}
                            invalid={Boolean(errors.nombre)}
                            autoComplete="given-name"
                            onChange={(event) => setValue('nombre', event.target.value)}
                            onBlur={() => validateField('nombre')}
                          />
                        </Field>
                      </FormCol>

                      <FormCol span={6}>
                        <Field
                          id="apellidos"
                          label="Apellidos (opcional)"
                          error={errors.apellidos}
                        >
                          <TextInput
                            id="apellidos"
                            name="apellidos"
                            value={values.apellidos}
                            maxLength={100}
                            invalid={Boolean(errors.apellidos)}
                            autoComplete="family-name"
                            onChange={(event) => setValue('apellidos', event.target.value)}
                            onBlur={() => validateField('apellidos')}
                          />
                        </Field>
                      </FormCol>

                      <FormCol span={6}>
                        <Field
                          id="correo"
                          label="Correo"
                          error={errors.correo}
                          hint="Dominios: @duoc.cl, @profesor.duoc.cl o @gmail.com"
                          required
                        >
                          <TextInput
                            id="correo"
                            name="correo"
                            type="email"
                            value={values.correo}
                            maxLength={100}
                            invalid={Boolean(errors.correo)}
                            autoComplete="email"
                            placeholder="tucorreo@duoc.cl"
                            onChange={(event) => setValue('correo', event.target.value)}
                            onBlur={() => validateField('correo')}
                          />
                        </Field>
                      </FormCol>

                      <FormCol span={6}>
                        <Field
                          id="telefono"
                          label="Teléfono (opcional)"
                          error={errors.telefono}
                          hint="Solo números, entre 8 y 15 dígitos."
                        >
                          <TextInput
                            id="telefono"
                            name="telefono"
                            type="tel"
                            value={values.telefono}
                            maxLength={15}
                            invalid={Boolean(errors.telefono)}
                            autoComplete="tel"
                            onChange={(event) => setValue('telefono', event.target.value)}
                            onBlur={() => validateField('telefono')}
                          />
                        </Field>
                      </FormCol>
                    </FormGrid>
                  </FormSection>

                  <FormSection
                    title="Seguridad"
                    description="Elige una contraseña entre 4 y 10 caracteres."
                  >
                    <FormGrid>
                      <FormCol span={6}>
                        <Field
                          id="password"
                          label="Contraseña"
                          error={errors.password}
                          hint="Entre 4 y 10 caracteres."
                          required
                        >
                          <TextInput
                            id="password"
                            name="password"
                            type="password"
                            value={values.password}
                            maxLength={10}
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
                          required
                        >
                          <TextInput
                            id="confirmar"
                            name="confirmar"
                            type="password"
                            value={values.confirmar}
                            maxLength={10}
                            invalid={Boolean(errors.confirmar)}
                            autoComplete="new-password"
                            onChange={(event) => setValue('confirmar', event.target.value)}
                            onBlur={() => validateField('confirmar')}
                          />
                        </Field>
                      </FormCol>
                    </FormGrid>
                  </FormSection>

                  <FormSection title="Ubicación" description="Así podremos coordinar tu despacho.">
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
                          label="Dirección (opcional)"
                          error={errors.direccion}
                        >
                          <TextInput
                            id="direccion"
                            name="direccion"
                            value={values.direccion}
                            maxLength={300}
                            placeholder="Ej: Av. Providencia 1234"
                            invalid={Boolean(errors.direccion)}
                            onChange={(event) => setValue('direccion', event.target.value)}
                            onBlur={() => validateField('direccion')}
                          />
                        </Field>
                      </FormCol>
                    </FormGrid>
                  </FormSection>

                  <FormActions
                    submitLabel="Crear mi cuenta"
                    cancelTo="/login"
                    cancelLabel="Ya tengo cuenta"
                  />
                </form>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
