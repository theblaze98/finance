import {
  IonButton,
  IonContent,
  IonInput,
  IonModal,
  IonNote,
  IonTextarea,
} from '@ionic/react';
import { useRef } from 'react';
import { AppDatePicker } from '@/components/AppDatePicker';
import { AppSelect, type AppSelectOption } from '@/components/AppSelect';
import { FormField } from '@/components/FormField';
import { ModalHeader } from '@/components/ModalHeader';
import { useZodForm } from '@/hooks/useZodForm';
import { transferInputSchema } from '@/schemas/finance';
import { useRateStore } from '@/store/rateStore';
import { useTransferStore } from '@/store/transferStore';
import { useUiStore, errorMessage } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import { nowIso, toLocalInput } from '@/utils/dates';
import { amountToMinor, convertMinor, formatMoney, formatRate, rateBetween } from '@/utils/money';

interface Props {
  open: boolean;
  onDismiss: () => void;
}

export function TransferFormModal({ open, onDismiss }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const close = (): void => {
    if (modalRef.current) void modalRef.current.dismiss();
    else onDismiss();
  };
  const wallets = useWalletStore((state) => state.wallets).filter((wallet) => wallet.status === 'active');
  const rate = useRateStore((state) => state.rate);
  const create = useTransferStore((state) => state.create);
  const notify = useUiStore((state) => state.notify);
  const form = useZodForm(transferInputSchema, {
    fromWalletId: wallets[0]?.id ?? '',
    toWalletId: wallets[1]?.id ?? '',
    amount: '',
    occurredAt: toLocalInput(nowIso()),
    description: null,
  });

  const from = wallets.find((wallet) => wallet.id === form.values.fromWalletId);
  const to = wallets.find((wallet) => wallet.id === form.values.toWalletId);
  const validAmount = /^\d{1,12}(\.\d{1,2})?$/.test(form.values.amount) && amountToMinor(form.values.amount) > 0;
  const appliedRate = from && to && rate ? rateBetween(from.currency, to.currency, rate.usdToVes) : null;
  const received = validAmount && appliedRate ? convertMinor(amountToMinor(form.values.amount), appliedRate) : 0;
  const walletOptions: AppSelectOption<string>[] = wallets.map((wallet) => ({
    value: wallet.id,
    label: wallet.name,
    description: `${wallet.currency} · ${formatMoney(wallet.balanceMinor, wallet.currency)}`,
  }));

  const save = form.submit(async (data) => {
    try {
      await create(data);
      notify('Transferencia registrada', 'success');
      close();
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  });

  return (
    <IonModal ref={modalRef} className="sheet-modal" isOpen={open} onIonModalDidDismiss={onDismiss} initialBreakpoint={1} breakpoints={[0, 1]}>
      <ModalHeader title="Nueva transferencia" onClose={close} />
      <IonContent className="ion-padding form-sheet">
        <form onSubmit={save}>
          <div className="transfer-route">
            <div className="min-w-0">
              <p className="eyebrow">Origen</p>
              <p className="mt-1 truncate text-[12px] font-medium">{from?.name ?? 'Sin cartera'}</p>
              <p className="text-[10px] text-[var(--text-muted)]">{from?.currency ?? '—'}</p>
            </div>
            <span className="transfer-arrow" aria-hidden="true">→</span>
            <div className="min-w-0 text-right">
              <p className="eyebrow">Destino</p>
              <p className="mt-1 truncate text-[12px] font-medium">{to?.name ?? 'Sin cartera'}</p>
              <p className="text-[10px] text-[var(--text-muted)]">{to?.currency ?? '—'}</p>
            </div>
          </div>

          <FormField label="Cartera de origen" error={form.errors.fromWalletId}>
            <AppSelect
              ariaLabel="Cartera de origen"
              value={form.values.fromWalletId}
              options={walletOptions}
              onChange={(walletId) => form.setField('fromWalletId', walletId)}
              searchable
            />
          </FormField>

          <FormField label="Cartera de destino" error={form.errors.toWalletId}>
            <AppSelect
              ariaLabel="Cartera de destino"
              value={form.values.toWalletId}
              options={walletOptions}
              onChange={(walletId) => form.setField('toWalletId', walletId)}
              searchable
            />
          </FormField>

          <p className="eyebrow mb-2">Monto enviado</p>
          <div className="amount-shell">
            <span className="amount-currency">{from?.currency ?? 'USD'}</span>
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

          {from && to && appliedRate ? (
            <div className="summary-block mt-5">
              <p className="eyebrow mb-1">Resumen de la operación</p>
              <div className="detail-strip">
                <span>Tasa aplicada</span>
                <span>1 {from.currency} = {formatRate(appliedRate)} {to.currency}</span>
              </div>
              <div className="detail-strip">
                <span>Recibe en destino</span>
                <span className={validAmount ? 'value-positive' : ''}>
                  {validAmount ? formatMoney(received, to.currency) : '—'}
                </span>
              </div>
              <div className="detail-strip">
                <span>Tasa guardada</span>
                <span>1 USD = {rate?.usdToVes} VES</span>
              </div>
            </div>
          ) : null}

          <FormField label="Fecha y hora" error={form.errors.occurredAt}>
            <AppDatePicker
              ariaLabel="Fecha y hora"
              value={form.values.occurredAt}
              onChange={(occurredAt) => form.setField('occurredAt', occurredAt)}
            />
          </FormField>

          <FormField label="Descripción (opcional)">
            <IonTextarea
              fill="solid"
              placeholder="Motivo de la transferencia"
              rows={2}
              value={form.values.description ?? ''}
              onIonInput={(event) => {
                const value = String(event.detail.value ?? '');
                form.setField('description', value.trim() === '' ? null : value);
              }}
            />
          </FormField>

          <IonButton expand="block" type="submit" disabled={wallets.length < 2}>
            Confirmar transferencia
          </IonButton>
          {wallets.length < 2 ? (
            <IonNote className="mt-2 block text-[11px] text-[var(--text-muted)]">
              Necesitas al menos dos carteras activas
            </IonNote>
          ) : null}
        </form>
      </IonContent>
    </IonModal>
  );
}
