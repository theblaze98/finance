import { IonButton, IonIcon } from '@ionic/react';

interface Props {
  icon: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: Props) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <IonIcon icon={icon} className="text-xl text-[var(--text-muted)]" />
      </div>
      <h3 className="m-0 text-[15px] font-semibold tracking-[-0.02em]">{title}</h3>
      {description ? (
        <p className="mt-2 mb-0 max-w-[280px] text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <IonButton fill="outline" size="small" className="mt-6" onClick={onAction}>
          {actionLabel}
        </IonButton>
      ) : null}
    </div>
  );
}
