import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Usuario } from '@/types';
import { validarContrasena, validarCorreo } from '@/utils/validaciones';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, TextInput } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';

interface LoginValues {
  correo: string;
  password: string;
  [key: string]: string;
}

export const Login = () => {
  const { login, usuarios, personalAdministrativo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [alerta, setAlerta] = useState('');

  usePageTitle('Iniciar sesión');

  const { values, errors, setValue, validateAll, validateField } = useForm<LoginValues>(
    { correo: '', password: '' },
    {
      validate: (current) => {
        const nextErrors: Partial<Record<keyof LoginValues, string>> = {};
        const correo = validarCorreo(current.correo);
        if (!correo.valido) nextErrors.correo = correo.mensaje;

        const password = validarContrasena(current.password);
        if (!password.valido) nextErrors.password = password.mensaje;

        return nextErrors;
      },
    }
  );

  const handleAutocompletarCuenta = (cuenta: Usuario) => {
    setAlerta('');
    setValue('correo', cuenta.correo);
    setValue('password', cuenta.password ?? '');
    showToast(`Credenciales cargadas para ${cuenta.nombre} (${cuenta.tipo}).`, 'info');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setAlerta('');

    if (!validateAll()) return;

    const resultado = login(values.correo, values.password);
    if (!resultado.exito) {
      setAlerta(resultado.mensaje);
      return;
    }

    showToast(`¡Bienvenido de vuelta! Sesión iniciada como ${resultado.tipo}.`);
    navigate(resultado.tipo === 'Administrador' || resultado.tipo === 'Vendedor' ? '/admin' : '/');
  };

  const clientesRegistrados = usuarios.filter((u) => u.tipo === 'Cliente');

  return (
    <div className="page auth-page">
      <div className="container">
        <div className="row g-4 g-lg-5 align-items-center">
          <div className="col-12 col-lg-5">
            <div className="auth-aside">
              <span className="hero-eyebrow">
                <Icon name="user" size={17} />
                Tu cuenta Wacoldo
              </span>
              <h1 className="auth-aside__title">Todo lo que compraste, siempre a mano.</h1>
              <p className="auth-aside__text">
                Inicia sesión para revisar tu carrito, gestionar tus datos o administrar el
                catálogo y el personal de la tienda en tiempo real.
              </p>
              <ul className="auth-benefits">
                <li>
                  <Icon name="shield" size={18} /> Roles reactivos para Administradores, Vendedores
                  y Clientes.
                </li>
                <li>
                  <Icon name="cart" size={18} /> Carrito e inventario sincronizados en tu
                  dispositivo.
                </li>
                <li>
                  <Icon name="heart" size={18} /> Arquitectura preparada para microservicios.
                </li>
              </ul>
            </div>
          </div>

          <div className="col-12 col-lg-7">
            <Card className="auth-card">
              <div className="card-body">
                <p className="page-header__eyebrow">Acceso</p>
                <h2 className="auth-card__title">Inicio de sesión</h2>
                <p className="auth-card__subtitle">
                  Ingresa con tu correo y contraseña o selecciona una cuenta registrada para probar.
                </p>

                {alerta && (
                  <Alert variant="danger" onDismiss={() => setAlerta('')}>
                    {alerta}
                  </Alert>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <Field
                    id="correo"
                    label="Correo"
                    error={errors.correo}
                    hint="Dominios aceptados: @duoc.cl, @profesor.duoc.cl, @gmail.com"
                    required
                  >
                    <TextInput
                      id="correo"
                      name="correo"
                      type="email"
                      value={values.correo}
                      invalid={Boolean(errors.correo)}
                      autoComplete="email"
                      placeholder="tucorreo@duoc.cl"
                      onChange={(event) => setValue('correo', event.target.value)}
                      onBlur={() => validateField('correo')}
                    />
                  </Field>

                  <Field id="password" label="Contraseña" error={errors.password} required>
                    <TextInput
                      id="password"
                      name="password"
                      type="password"
                      value={values.password}
                      invalid={Boolean(errors.password)}
                      autoComplete="current-password"
                      placeholder="Tu contraseña"
                      onChange={(event) => setValue('password', event.target.value)}
                      onBlur={() => validateField('password')}
                    />
                  </Field>

                  <ActionBar
                    nodes={[
                      {
                        keyId: 'registro',
                        label: 'Crear una cuenta',
                        to: '/registro',
                        variant: 'outline',
                      },
                      {
                        keyId: 'entrar',
                        label: 'Iniciar sesión',
                        type: 'submit',
                        variant: 'primary',
                        icon: 'arrow-right',
                        iconPosition: 'end',
                        className: 'w-100 w-sm-auto',
                      },
                    ]}
                    align="between"
                    className="auth-actions"
                  />
                </form>

                <Alert variant="info" className="mt-4 mb-0">
                  <div className="d-flex flex-column gap-2">
                    <div>
                      <strong>
                        Personal administrativo activo ({personalAdministrativo.length}):
                      </strong>{' '}
                      <span className="small text-secondary">
                        Haz clic en una cuenta para autocompletar sus credenciales
                      </span>
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      {personalAdministrativo.map((cuenta) => (
                        <Button
                          key={cuenta.correo}
                          type="button"
                          size="sm"
                          variant="soft"
                          onClick={() => handleAutocompletarCuenta(cuenta)}
                        >
                          <Badge
                            tone={cuenta.tipo === 'Administrador' ? 'primary' : 'accent'}
                            className="me-1"
                          >
                            {cuenta.tipo}
                          </Badge>
                          <span>
                            {cuenta.correo} / {cuenta.password}
                          </span>
                        </Button>
                      ))}
                    </div>

                    {clientesRegistrados.length > 0 && (
                      <div className="pt-1 border-top">
                        <strong className="small d-block mb-1">
                          Clientes registrados ({clientesRegistrados.length}):
                        </strong>
                        <div className="d-flex flex-wrap gap-2">
                          {clientesRegistrados.map((cliente) => (
                            <Button
                              key={cliente.correo}
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleAutocompletarCuenta(cliente)}
                            >
                              {cliente.nombre}: {cliente.correo}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Alert>

                <p className="auth-card__footer mb-0">
                  ¿Primera vez aquí? <Link to="/registro">Regístrate en un minuto</Link>.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
