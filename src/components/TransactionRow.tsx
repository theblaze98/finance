import { IonIcon, IonItem, IonLabel } from '@ionic/react';
import {
  arrowDownOutline,
  arrowUpOutline,
  constructOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { CurrencyAmount } from '@/components/CurrencyAmount';
import { displayAmount } from '@/services/moneyService';
import { useUiStore } from '@/store/uiStore';
import type { Currency, TransactionWithDetails } from '@/types/finance';
import { formatTime } from '@/utils/dates';
import { formatMoney } from '@/utils/money';

interface Props {
  transaction: TransactionWithDetails;
  displayCurrency: Currency;
  rate: string;
  onClick?: () => void;
}

const ICONS = {
  income: arrowDownOutline,
  expense: arrowUpOutline,
  adjustment: constructOutline,
  transfer_out: swapHorizontalOutline,
  transfer_in: swapHorizontalOutline,
} as const;

export function TransactionRow({ transaction, displayCurrency, rate, onClick }: Props) {
  const hidden = useUiStore((state) => state.hideAmounts);
  const isIncome = transaction.type === 'income' || transaction.type === 'transfer_in' || (transaction.type === 'adjustment' && transaction.amountMinor > 0);
  const isTransfer = transaction.type.startsWith('transfer');
  const value = displayAmount(transaction.amountMinor, transaction.currency, displayCurrency, rate);

  return (
    <IonItem button={onClick !== undefined} onClick={onClick} detail={false} className="transaction-row">
      <div slot="start" className={`transaction-icon ${isIncome ? 'income' : 'expense'}`}>
        <IonIcon icon={ICONS[transaction.type]} />
      </div>
      <IonLabel className="py-3">
        <h3 className="truncate text-[13px] font-semibold">{transaction.description}</h3>
        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
          {isTransfer ? 'Transferencia' : transaction.categoryName ?? 'Sin categoría'} · {transaction.walletName} · {formatTime(transaction.occurredAt)}
        </p>
      </IonLabel>
      <div slot="end" className="ml-3 shrink-0 text-right">
        <div className={`amount-primary ${isIncome ? 'value-positive' : 'value-negative'}`}>
          <CurrencyAmount minor={value} currency={displayCurrency} showSign />
        </div>
        <div className="amount-secondary mt-1">
          {hidden ? '••••••' : formatMoney(transaction.amountMinor, transaction.currency)}
        </div>
      </div>
    </IonItem>
  );
}
