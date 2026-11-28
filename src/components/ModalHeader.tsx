import { IonButton, IonIcon, IonToolbar } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';

interface Props {
  title: string;
  onClose: () => void;
}

export function ModalHeader({ title, onClose }: Props) {
  return (
    <IonToolbar className="modal-header">
      <span className="sheet-handle" aria-hidden="true" />
      <h2 className="modal-title">{title}</h2>
      <IonButton fill="clear" slot="end" onClick={onClose} aria-label="Cerrar">
        <IonIcon icon={closeOutline} slot="icon-only" />
      </IonButton>
    </IonToolbar>
  );
}
