import { IonToast } from '@ionic/react';
import { useUiStore } from '@/store/uiStore';

export function GlobalToast() {
  const toast = useUiStore((state) => state.toast);
  const dismiss = useUiStore((state) => state.dismissToast);

  return (
    <IonToast
      isOpen={toast !== null}
      message={toast?.message ?? ''}
      duration={3200}
      color={toast?.tone === 'error' ? 'danger' : 'primary'}
      position="top"
      onIonToastDidDismiss={dismiss}
    />
  );
}
