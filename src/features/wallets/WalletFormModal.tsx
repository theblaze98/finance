import {
  IonButton,
  IonContent,
  IonInput,
  IonModal,
  IonSegment,
  IonSegmentButton,
} from '@ionic/react';
import { useRef } from 'react';
import { FormField } from '@/components/FormField';
import { ModalHeader } from '@/components/ModalHeader';
import { useZodForm } from '@/hooks/useZodForm';
import { walletInputSchema } from '@/schemas/finance';
import { useSettingsStore } from '@/store/settingsStore';
import { useUiStore, errorMessage } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { WalletWithBalance } from '@/types/finance';
import { minorToDecimalString } from '@/utils/money';

interface Props {
  open: boolean;
  wallet?: WalletWithBalance | undefined;
  onDismiss: () => void;
}

export function WalletFormModal({ open, wallet, onDismiss }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const close = (): void => {
    if (modalRef.current) void modalRef.current.dismiss();
    else onDismiss();
  };
  const notify = useUiStore((state) => state.notify);
  const setBusy = useUiStore((state) => state.setBusy);
  const create = useWalletStore((state) => state.create);
  const edit = useWalletStore((state) => state.edit);
  const defaultCurrency = useSettingsStore((state) => state.settings?.defaultWalletCurrency ?? 'USD');
  const form = useZodForm(walletInputSchema, {
    name: wallet?.name ?? '',
    currency: wallet?.currency ?? defaultCurrency,
    initialBalance: wallet ? minorToDecimalString(wallet.initialBalanceMinor) : '0',
  });

  const save = form.submit(async (data) => {
    setBusy(true);
    try {
      if (wallet) await edit(wallet.id, data);
      else await create(data);
      notify(wallet ? 'Cartera actualizada' : 'Cartera creada', 'success');
      close();
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  });

  return (
    <IonModal ref={modalRef} className="sheet-modal" isOpen={open} onIonModalDidDismiss={onDismiss} initialBreakpoint={1} breakpoints={[0, 1]}>
      <ModalHeader title={wallet ? 'Editar cartera' : 'Nueva cartera'} onClose={close} />
      <IonContent className="ion-padding form-sheet">
        <form onSubmit={save}>
          <FormField label="Nombre" error={form.errors.name}>
            <IonInput
              fill="solid"
              placeholder="Ej. Efectivo USD"
              value={form.values.name}
              onIonInput={(event) => form.setField('name', String(event.detail.value ?? ''))}
            />
          </FormField>

          <FormField label="Moneda principal" error={form.errors.currency}>
            <IonSegment
              value={form.values.currency}
              onIonChange={(event) => form.setField('currency', event.detail.value as 'VES' | 'USD')}
              aria-label="Moneda de la cartera"
            >
              <IonSegmentButton value="USD"><span className="text-[11px]">USD</span></IonSegmentButton>
              <IonSegmentButton value="VES"><span className="text-[11px]">VES</span></IonSegmentButton>
            </IonSegment>
          </FormField>

          <FormField
            label="Saldo inicial"
            error={form.errors.initialBalance}
            hint={wallet ? 'Para cambiar el saldo usa «Ajustar saldo»' : 'En la moneda de la cartera'}
          >
            <div className="amount-shell">
              <span className="amount-currency">{form.values.currency}</span>
              <IonInput
                fill="solid"
                className="amount-input"
                placeholder="0.00"
                inputmode="decimal"
                disabled={Boolean(wallet)}
                value={form.values.initialBalance}
                onIonInput={(event) => form.setField('initialBalance', String(event.detail.value ?? ''))}
              />
            </div>
          </FormField>

          <IonButton expand="block" type="submit" className="mt-4">
            Guardar cartera
          </IonButton>
        </form>
      </IonContent>
    </IonModal>
  );
}
