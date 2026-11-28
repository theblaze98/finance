import {
  IonButton,
  IonContent,
  IonInput,
  IonModal,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
} from '@ionic/react';
import { useRef } from 'react';
import { AppDatePicker } from '@/components/AppDatePicker';
import { AppSelect, type AppSelectOption } from '@/components/AppSelect';
import { FormField } from '@/components/FormField';
import { ModalHeader } from '@/components/ModalHeader';
import { useZodForm } from '@/hooks/useZodForm';
import { transactionInputSchema, type TransactionInput } from '@/schemas/finance';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useUiStore, errorMessage } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { Currency, EditableTransactionType, TransactionWithDetails } from '@/types/finance';
import { nowIso, toLocalInput } from '@/utils/dates';
import { minorToDecimalString } from '@/utils/money';

interface Props {
  open: boolean;
  transaction?: TransactionWithDetails | undefined;
  defaultType?: EditableTransactionType;
  onDismiss: () => void;
}

function initialValues(
  transaction: TransactionWithDetails | undefined,
  defaultType: EditableTransactionType,
  firstWalletId: string,
): TransactionInput {
  if (transaction) {
    return {
      type:
        transaction.type === 'income' || transaction.type === 'expense'
          ? transaction.type
          : 'adjustment',
      walletId: transaction.walletId,
      amount: minorToDecimalString(Math.abs(transaction.amountMinor)),
      direction: transaction.amountMinor < 0 ? 'decrease' : 'increase',
      description: transaction.description,
      categoryId: transaction.categoryId,
      occurredAt: toLocalInput(transaction.occurredAt),
      notes: transaction.notes,
    };
  }
  return {
    type: defaultType,
    walletId: firstWalletId,
    amount: '',
    direction: 'increase',
    description: '',
    categoryId: null,
    occurredAt: toLocalInput(nowIso()),
    notes: null,
  };
}

export function TransactionFormModal({ open, transaction, defaultType = 'expense', onDismiss }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const close = (): void => {
    if (modalRef.current) void modalRef.current.dismiss();
    else onDismiss();
  };
  const wallets = useWalletStore((state) => state.wallets);
  const categories = useSettingsStore((state) => state.categories);
  const create = useTransactionStore((state) => state.create);
  const edit = useTransactionStore((state) => state.edit);
  const notify = useUiStore((state) => state.notify);
  const availableWallets = wallets.filter((wallet) => wallet.status === 'active' || wallet.id === transaction?.walletId);
  const form = useZodForm(
    transactionInputSchema,
    initialValues(transaction, defaultType, availableWallets[0]?.id ?? ''),
  );

  const selectedWallet = availableWallets.find((wallet) => wallet.id === form.values.walletId);
  const currency: Currency = selectedWallet?.currency ?? 'USD';
  const changeCurrency = (value: Currency): void => {
    const wallet = availableWallets.find((item) => item.currency === value);
    if (wallet) form.setField('walletId', wallet.id);
  };

  const relevantCategories = categories.filter(
    (category) => category.kind === (form.values.type === 'income' ? 'income' : 'expense'),
  );

  const walletOptions: AppSelectOption<string>[] = availableWallets.map((wallet) => ({
    value: wallet.id,
    label: wallet.name,
    description: wallet.currency,
  }));

  const categoryOptions: AppSelectOption<string>[] = [
    { value: 'none', label: 'Sin categoría' },
    ...relevantCategories.map((category) => ({ value: category.id, label: category.name })),
  ];

  const currencyButton = (value: Currency) => {
    const label = <span className="text-[11px]">{value}</span>;
    const disabled = !availableWallets.some((wallet) => wallet.currency === value);
    return disabled ? (
      <IonSegmentButton value={value} disabled>{label}</IonSegmentButton>
    ) : (
      <IonSegmentButton value={value}>{label}</IonSegmentButton>
    );
  };

  const save = form.submit(async (data) => {
    try {
      if (transaction) await edit(transaction.id, data);
      else await create(data);
      notify(transaction ? 'Movimiento actualizado' : 'Movimiento registrado', 'success');
      close();
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  });

  return (
    <IonModal ref={modalRef} className="sheet-modal" isOpen={open} onIonModalDidDismiss={onDismiss} initialBreakpoint={1} breakpoints={[0, 1]}>
      <ModalHeader title={transaction ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={close} />
      <IonContent className="ion-padding form-sheet">
        <form onSubmit={save}>
          <p className="eyebrow mb-2">Monto</p>
          <div className="amount-shell">
            <span className="amount-currency">{currency}</span>
            <IonInput
              fill="solid"
              className="amount-input"
              placeholder="0.00"
              inputmode="decimal"
              value={form.values.amount}
              onIonInput={(event) => form.setField('amount', String(event.detail.value ?? ''))}
            />
          </div>
          {form.errors.amount ? (
            <IonNote color="danger" className="mt-2 block text-[11px]">{form.errors.amount}</IonNote>
          ) : null}

          <p className="eyebrow form-group-label">Operación</p>
          <IonSegment
            value={currency}
            onIonChange={(event) => changeCurrency(event.detail.value as Currency)}
            className="form-segment"
            aria-label="Moneda del movimiento"
          >
            {currencyButton('USD')}
            {currencyButton('VES')}
          </IonSegment>

          <IonSegment
            value={form.values.type}
            onIonChange={(event) => form.setField('type', event.detail.value as EditableTransactionType)}
            className="form-segment"
            aria-label="Tipo de movimiento"
          >
            <IonSegmentButton value="income"><span className="text-[11px]">Ingreso</span></IonSegmentButton>
            <IonSegmentButton value="expense"><span className="text-[11px]">Gasto</span></IonSegmentButton>
            <IonSegmentButton value="adjustment"><span className="text-[11px]">Ajuste</span></IonSegmentButton>
          </IonSegment>

          <p className="eyebrow form-group-label">Detalle de la operación</p>
          <FormField label="Cartera" error={form.errors.walletId}>
            <AppSelect
              ariaLabel="Cartera"
              value={form.values.walletId}
              options={walletOptions}
              onChange={(walletId) => form.setField('walletId', walletId)}
              searchable
            />
          </FormField>

          {form.values.type === 'adjustment' ? (
            <FormField label="Dirección del ajuste">
              <IonSegment
                value={form.values.direction ?? 'increase'}
                onIonChange={(event) =>
                  form.setField('direction', event.detail.value as 'increase' | 'decrease')
                }
              >
                <IonSegmentButton value="increase"><span className="text-[11px]">Aumentar</span></IonSegmentButton>
                <IonSegmentButton value="decrease"><span className="text-[11px]">Disminuir</span></IonSegmentButton>
              </IonSegment>
            </FormField>
          ) : null}

          <FormField label="Descripción" error={form.errors.description}>
            <IonInput
              fill="solid"
              placeholder="Ej. Alquiler, nómina, mercado"
              value={form.values.description}
              onIonInput={(event) => form.setField('description', String(event.detail.value ?? ''))}
            />
          </FormField>

          {form.values.type !== 'adjustment' ? (
            <FormField label="Categoría">
              <AppSelect
                ariaLabel="Categoría"
                value={form.values.categoryId ?? 'none'}
                options={categoryOptions}
                onChange={(categoryId) => form.setField('categoryId', categoryId === 'none' ? null : categoryId)}
                searchable
              />
            </FormField>
          ) : null}

          <p className="eyebrow form-group-label">Fecha y notas</p>
          <FormField label="Fecha y hora" error={form.errors.occurredAt}>
            <AppDatePicker
              ariaLabel="Fecha y hora"
              value={form.values.occurredAt}
              onChange={(occurredAt) => form.setField('occurredAt', occurredAt)}
            />
          </FormField>

          <FormField label="Notas (opcional)" error={form.errors.notes}>
            <IonTextarea
              fill="solid"
              placeholder="Detalles adicionales"
              rows={2}
              value={form.values.notes ?? ''}
              onIonInput={(event) => {
                const value = String(event.detail.value ?? '');
                form.setField('notes', value.trim() === '' ? null : value);
              }}
            />
          </FormField>

          <IonButton expand="block" type="submit" className="mt-2">
            {transaction ? 'Guardar cambios' : 'Registrar movimiento'}
          </IonButton>
        </form>
      </IonContent>
    </IonModal>
  );
}
