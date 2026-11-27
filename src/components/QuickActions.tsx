import { IonIcon } from '@ionic/react';
import { cashOutline, receiptOutline, swapHorizontalOutline } from 'ionicons/icons';

interface Props {
  onIncome: () => void;
  onExpense: () => void;
  onTransfer: () => void;
  className?: string;
}

export function QuickActions({ onIncome, onExpense, onTransfer, className = '' }: Props) {
  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`} aria-label="Acciones rápidas">
      <button type="button" className="quick-action" onClick={onIncome} aria-label="Registrar ingreso">
        <IonIcon icon={cashOutline} />
        <span>Ingreso</span>
      </button>
      <button type="button" className="quick-action" onClick={onExpense} aria-label="Registrar gasto">
        <IonIcon icon={receiptOutline} />
        <span>Gasto</span>
      </button>
      <button type="button" className="quick-action" onClick={onTransfer} aria-label="Registrar transferencia">
        <IonIcon icon={swapHorizontalOutline} />
        <span>Transferir</span>
      </button>
    </div>
  );
}
