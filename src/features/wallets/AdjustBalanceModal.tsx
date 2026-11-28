import {
  IonButton,
  IonContent,
  IonInput,
  IonModal,
  IonTextarea,
} from '@ionic/react';
import { useRef } from 'react';
import { FormField } from '@/components/FormField';
import { ModalHeader } from '@/components/ModalHeader';
import { useZodForm } from '@/hooks/useZodForm';
import { nonnegativeAmountSchema } from '@/schemas/finance';
import { useUiStore, errorMessage } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { WalletWithBalance } from '@/types/finance';
import { amountToMinor, formatMoney, minorToDecimalString } from '@/utils/money';
import { z } from 'zod';

const adjustSchema = z.object({
  target: nonnegativeAmountSchema,
  description: z.string().trim().min(1, 'Indica el motivo del ajuste').max(140),
});

interface Props {
  open: boolean;
  wallet: WalletWithBalance | null;
  onDismiss: () => void;
}

export function AdjustBalanceModal({ open, wallet, onDismiss }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const close = (): void => {
    if (modalRef.current) void modalRef.current.dismiss();
    else onDismiss();
  };
  const notify = useUiStore((state) => state.notify);
  const adjust = useWalletStore((state) => state.adjust);
  const form = useZodForm(adjustSchema, {
    target: wallet ? minorToDecimalString(wallet.balanceMinor) : '0',
    description: 'Ajuste manual de saldo',
  });

  const save = form.submit(async (data) => {
    if (!wallet) return;
    try {
      await adjust(wallet.id, amountToMinor(data.target), data.description);
      notify('Saldo ajustado y registrado en el historial', 'success');
      close();
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  });

  return (
    <IonModal ref={modalRef} className="sheet-modal" isOpen={open} onIonModalDidDismiss={onDismiss} initialBreakpoint={0.85} breakpoints={[0, 0.85, 1]}>
      <ModalHeader title="Ajustar saldo" onClose={close} />
      <IonContent className="ion-padding form-sheet">
        {wallet ? (
          <>
            <p className="eyebrow mb-1">Saldo actual</p>
            <p className="mb-5 font-mono text-[15px] font-semibold tabular-nums">
              {formatMoney(wallet.balanceMinor, wallet.currency)}
            </p>
            <form onSubmit={save}>
              <FormField label={`Nuevo saldo (${wallet.currency})`} error={form.errors.target}>
                <div className="amount-shell">
                  <span className="amount-currency">{wallet.currency}</span>
                  <IonInput
                    fill="solid"
                    className="amount-input"
                    placeholder="0.00"
                    inputmode="decimal"
                    value={form.values.target}
                    onIonInput={(event) => form.setField('target', String(event.detail.value ?? ''))}
                  />
                </div>
              </FormField>
              <FormField label="Motivo" error={form.errors.description}>
                <IonTextarea
                  fill="solid"
                  placeholder="Motivo del ajuste"
                  rows={2}
                  value={form.values.description}
                  onIonInput={(event) => form.setField('description', String(event.detail.value ?? ''))}
                />
              </FormField>
              <IonButton expand="block" type="submit">
                Registrar ajuste
              </IonButton>
            </form>
          </>
        ) : null}
      </IonContent>
    </IonModal>
  );
}
