import { IonAlert } from '@ionic/react';
import { useRef } from 'react';

interface Props {
  open: boolean;
  header: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  dangerous?: boolean;
}

export function ConfirmDialog({
  open,
  header,
  message,
  confirmLabel = 'Confirmar',
  onConfirm,
  onCancel,
  dangerous = false,
}: Props) {
  const alertRef = useRef<HTMLIonAlertElement>(null);

  const finish = (callback: () => void): void => {
    if (alertRef.current) void alertRef.current.dismiss().then(callback);
    else callback();
  };

  return (
    <IonAlert
      ref={alertRef}
      isOpen={open}
      header={header}
      message={message}
      buttons={[
        { text: 'Cancelar', role: 'cancel', handler: () => finish(onCancel) },
        dangerous
          ? { text: confirmLabel, role: 'destructive', handler: () => finish(onConfirm) }
          : { text: confirmLabel, handler: () => finish(onConfirm) },
      ]}
    />
  );
}
