import type { ReactNode } from 'react';
import { IonNote } from '@ionic/react';

interface Props {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}

export function FormField({ label, error, hint, children }: Props) {
  return (
    <div className={`field mb-4 ${error ? 'has-error' : ''}`}>
      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
        {label}
      </label>
      {children}
      {error ? (
        <IonNote color="danger" className="mt-1.5 block text-[11px]">
          {error}
        </IonNote>
      ) : hint ? (
        <IonNote className="mt-1.5 block text-[11px]">{hint}</IonNote>
      ) : null}
    </div>
  );
}
