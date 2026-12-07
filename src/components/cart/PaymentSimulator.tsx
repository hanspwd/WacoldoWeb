import type { Pago } from '@/types';
import { ActionBar } from '@/components/ui/ActionGroup';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Price } from '@/components/ui/Price';

interface PaymentSimulatorProps {
  pago: Pago;
  procesando: boolean;
  onResult: (aprobado: boolean) => void;
}

/**
 * Pasarela de pago simulada. NO hay pasarela real integrada: el usuario elige el
 * resultado (aprobado/rechazado) para demostrar la Saga del checkout en pagos-service.
 */
export const PaymentSimulator = ({ pago, procesando, onResult }: PaymentSimulatorProps) => (
  <div className="page container page-stack">
    <Card className="order-success">
      <div className="card-body">
        <span className="order-success__icon" aria-hidden="true">
          <Icon name="shield" size={34} />
        </span>
        <p className="page-header__eyebrow">Pasarela de pago (simulada)</p>
        <h1 className="order-success__title">Confirma tu pago</h1>
        <p className="order-success__text">
          Pedido <strong>{pago.pedidoId}</strong>
        </p>
        <p className="order-success__text">
          Transacción <code>{pago.transaccionId}</code> · Proveedor {pago.proveedor}
        </p>
        <p className="order-success__text">
          Monto a pagar: <Price value={pago.monto ?? 0} size="lg" />
        </p>
        <p className="form-text">
          Demo sin pasarela real: elige el resultado para ver la Saga (pago aprobado confirma el
          pedido; rechazado cancela el pedido y repone el stock).
        </p>
        <ActionBar
          nodes={[
            {
              keyId: 'rechazar',
              label: 'Rechazar pago',
              variant: 'danger',
              icon: 'alert',
              disabled: procesando,
              onClick: () => onResult(false),
            },
            {
              keyId: 'aprobar',
              label: 'Aprobar pago',
              variant: 'primary',
              icon: 'check',
              loading: procesando,
              disabled: procesando,
              onClick: () => onResult(true),
            },
          ]}
          align="center"
        />
      </div>
    </Card>
  </div>
);
