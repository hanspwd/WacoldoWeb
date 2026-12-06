import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  PLANTILLAS_MOCK_CONTACTO,
  crearTicketContactoMock,
  guardarMensaje,
} from '@/services/messages';
import {
  validarComentario,
  validarCorreo,
  validarLargo,
  validarRequerido,
} from '@/utils/validaciones';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, Textarea, TextInput } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormActions } from '@/components/forms/FormActions';
import { useToast } from '@/context/ToastContext';
import type { MensajeContacto } from '@/types';
import { useForm } from '@/hooks/useForm';
import { usePageTitle } from '@/hooks/usePageTitle';

interface ContactValues {
  nombre: string;
  correo: string;
  asunto: string;
  contenido: string;
  [key: string]: string;
}

export const Contact = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [ultimoTicket, setUltimoTicket] = useState<MensajeContacto | null>(null);

  usePageTitle('Contacto');

  const esPersonalInterno =
    user?.tipo === 'SuperAdmin' ||
    user?.tipo === 'Administrador' ||
    user?.tipo === 'Vendedor';

  const { values, errors, setValue, reset, validateAll, validateField } = useForm<ContactValues>(
    { nombre: '', correo: '', asunto: '', contenido: '' },
    {
      validate: (current) => {
        const nextErrors: Partial<Record<keyof ContactValues, string>> = {};

        let nombre = validarRequerido(current.nombre, 'Nombre completo');
        if (nombre.valido) nombre = validarLargo(current.nombre, null, 100, 'Nombre completo');
        if (!nombre.valido) nextErrors.nombre = nombre.mensaje;

        const correo = validarCorreo(current.correo);
        if (!correo.valido) nextErrors.correo = correo.mensaje;

        const contenido = validarComentario(current.contenido);
        if (!contenido.valido) nextErrors.contenido = contenido.mensaje;

        return nextErrors;
      },
    }
  );

  const handleCargarMockEnFormulario = (idx: number) => {
    const plantilla = PLANTILLAS_MOCK_CONTACTO[idx];
    if (!plantilla) return;
    setValue('nombre', plantilla.nombre);
    setValue('correo', plantilla.correo);
    setValue('asunto', `[MOCK] ${plantilla.asunto}`);
    setValue('contenido', plantilla.comentario);
    setUltimoTicket(null);
    showToast(`Datos Mock cargados: "${plantilla.asunto}".`, 'info');
  };

  const handleDispararMockDirecto = () => {
    const creado = crearTicketContactoMock();
    setUltimoTicket(creado);
    showToast(
      `Ticket ${creado.id} enviado a las bandejas de Vendedor y Administrador.`,
      'info'
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validateAll()) return;

    const creado = guardarMensaje({
      nombre: values.nombre,
      correo: values.correo,
      asunto: values.asunto.trim() || 'Solicitud desde formulario de contacto',
      comentario: values.contenido,
    });

    reset({ nombre: '', correo: '', asunto: '', contenido: '' });
    setUltimoTicket(creado);
    showToast(`Ticket ${creado.id} generado y enviado a Vendedor y Administrador.`);
  };

  return (
    <div className="page container page-stack">
      <PageHeader
        eyebrow="Contacto y Mesa de Ayuda"
        title="Conversemos"
        description="Cada solicitud genera un ticket de atención que llega inicialmente a Vendedor y Administrador, con escalamiento jerárquico hasta super-admin."
        actions={[
          {
            keyId: 'revisar-tickets',
            label: esPersonalInterno ? 'Ir a bandeja de tickets' : 'Acceso personal (revisar tickets)',
            to: esPersonalInterno ? '/admin/tickets' : '/login',
            variant: 'outline',
            icon: 'mail',
          },
        ]}
      />

      <div className="row g-4 g-lg-5 align-items-start">
        <div className="col-12 col-lg-4">
          <Card className="contact-info">
            <div className="card-body">
              <h2 className="h4 mb-3">Canales y enrutamiento</h2>
              <p className="text-secondary">
                Nuestro equipo gestiona cada solicitud mediante trazabilidad por niveles operativos.
              </p>

              <div className="p-3 rounded-3 border bg-light mb-3">
                <span className="small fw-bold text-uppercase text-secondary d-block mb-2">
                  Ruta del ticket al enviar
                </span>
                <div className="d-flex flex-column gap-1 small">
                  <div>
                    <Badge tone="accent">1. Llegada inicial</Badge>{' '}
                    <strong>Vendedor y Administrador</strong>
                  </div>
                  <div>
                    <Badge tone="primary">2. Primer escalado</Badge>{' '}
                    <span>Vendedor → Administrador</span>
                  </div>
                  <div>
                    <Badge tone="danger">3. Escalado crítico</Badge>{' '}
                    <span>Administrador → super-admin</span>
                  </div>
                </div>
              </div>

              <ul className="contact-channels">
                <li>
                  <span className="contact-channels__icon"><Icon name="mail" size={19} /></span>
                  <div>
                    <strong>Correo</strong>
                    <span>hola@wacaldostore.cl</span>
                  </div>
                </li>
                <li>
                  <span className="contact-channels__icon"><Icon name="phone" size={19} /></span>
                  <div>
                    <strong>Teléfono</strong>
                    <span>+56 2 2345 6789</span>
                  </div>
                </li>
                <li>
                  <span className="contact-channels__icon"><Icon name="clock" size={19} /></span>
                  <div>
                    <strong>Horario</strong>
                    <span>Lunes a viernes, 9:00 a 18:00</span>
                  </div>
                </li>
              </ul>

              <ActionBar
                nodes={[
                  {
                    keyId: 'correo',
                    label: 'Escribir por correo',
                    href: 'mailto:hola@wacaldostore.cl',
                    variant: 'outline',
                    icon: 'mail',
                  },
                  {
                    keyId: 'llamar',
                    label: 'Llamar',
                    href: 'tel:+56223456789',
                    variant: 'ghost',
                    icon: 'phone',
                  },
                ]}
              />
            </div>
          </Card>
        </div>

        <div className="col-12 col-lg-8">
          <Card className="contact-form">
            <div className="card-body">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h2 className="h4 mb-1">Envíanos un mensaje</h2>
                  <p className="text-secondary mb-0">
                    Completa el formulario o utiliza el generador Mock para probar hacia dónde llega el ticket.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  icon="sparkles"
                  onClick={handleDispararMockDirecto}
                >
                  Enviar Ticket Mock 1-clic
                </Button>
              </div>

              <div className="p-3 rounded-3 border bg-light mb-4">
                <span className="small text-secondary d-block mb-2">
                  <strong>Pruebas rápidas (Mock):</strong> Autocompleta el formulario con un escenario de prueba:
                </span>
                <div className="d-flex flex-wrap gap-2">
                  {PLANTILLAS_MOCK_CONTACTO.map((item, idx) => (
                    <Button
                      key={item.asunto}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCargarMockEnFormulario(idx)}
                    >
                      Cargar Mock #{idx + 1}: {item.prioridad}
                    </Button>
                  ))}
                </div>
              </div>

              {ultimoTicket && (
                <Alert variant="success" onDismiss={() => setUltimoTicket(null)}>
                  <div className="d-flex flex-column gap-2">
                    <div>
                      <strong>¡Solicitud registrada con código {ultimoTicket.id}!</strong>{' '}
                      Tu ticket llegó a las bandejas de <strong>Vendedor</strong> y{' '}
                      <strong>Administrador</strong> (estado: <code>ABIERTO</code>).
                    </div>
                    <div>
                      <Button
                        to={esPersonalInterno ? '/admin/tickets' : '/login'}
                        size="sm"
                        variant="primary"
                        icon="arrow-right"
                        iconPosition="end"
                      >
                        {esPersonalInterno
                          ? 'Revisar y escalar ticket en /admin/tickets'
                          : 'Iniciar sesión (Vendedor / Admin) para revisar ticket'}
                      </Button>
                    </div>
                  </div>
                </Alert>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <Field id="nombre" label="Nombre completo" error={errors.nombre} required>
                      <TextInput
                        id="nombre"
                        name="nombre"
                        value={values.nombre}
                        maxLength={100}
                        invalid={Boolean(errors.nombre)}
                        autoComplete="name"
                        onChange={(event) => {
                          setValue('nombre', event.target.value);
                          setUltimoTicket(null);
                        }}
                        onBlur={() => validateField('nombre')}
                      />
                    </Field>
                  </div>

                  <div className="col-12 col-md-6">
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
                        onChange={(event) => {
                          setValue('correo', event.target.value);
                          setUltimoTicket(null);
                        }}
                        onBlur={() => validateField('correo')}
                      />
                    </Field>
                  </div>

                  <div className="col-12">
                    <Field
                      id="asunto"
                      label="Asunto de la solicitud (opcional)"
                      hint="Ej: Consulta de stock, garantía o despacho"
                    >
                      <TextInput
                        id="asunto"
                        name="asunto"
                        value={values.asunto}
                        maxLength={140}
                        placeholder="Ej: Consulta sobre estado de mi pedido"
                        onChange={(event) => {
                          setValue('asunto', event.target.value);
                          setUltimoTicket(null);
                        }}
                      />
                    </Field>
                  </div>

                  <div className="col-12">
                    <Field
                      id="contenido"
                      label="Mensaje"
                      error={errors.contenido}
                      hint={`${values.contenido.length}/500 caracteres`}
                      required
                    >
                      <Textarea
                        id="contenido"
                        name="contenido"
                        rows={5}
                        maxLength={500}
                        value={values.contenido}
                        invalid={Boolean(errors.contenido)}
                        onChange={(event) => {
                          setValue('contenido', event.target.value);
                          setUltimoTicket(null);
                        }}
                        onBlur={() => validateField('contenido')}
                      />
                    </Field>
                  </div>
                </div>

                <FormActions submitLabel="Enviar solicitud de contacto" align="start" />
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
