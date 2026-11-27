import { IonSpinner } from '@ionic/react';

export function LoadingState({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[var(--text-muted)]">
      <IonSpinner name="crescent" color="primary" />
      <span>{label}</span>
    </div>
  );
}
