import { useRef, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonModal,
} from '@ionic/react';
import { createOutline, trashOutline } from 'ionicons/icons';
import { AppSelect, type AppSelectOption } from '@/components/AppSelect';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FormField } from '@/components/FormField';
import { ModalHeader } from '@/components/ModalHeader';
import { useZodForm } from '@/hooks/useZodForm';
import { categoryInputSchema } from '@/schemas/finance';
import { useSettingsStore } from '@/store/settingsStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import type { Category, CategoryKind } from '@/types/finance';

interface Props {
  open: boolean;
  onDismiss: () => void;
}

const DEFAULT_COLOR = '#52525b';

const KIND_OPTIONS: AppSelectOption<string>[] = [
  { value: 'expense', label: 'Gasto', description: 'Categoría para egresos' },
  { value: 'income', label: 'Ingreso', description: 'Categoría para entradas' },
];

export function CategoryManagerModal({ open, onDismiss }: Props) {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const close = (): void => {
    if (modalRef.current) void modalRef.current.dismiss();
    else onDismiss();
  };
  const { categories, addCategory, editCategory, removeCategory } = useSettingsStore();
  const notify = useUiStore((state) => state.notify);
  const [editing, setEditing] = useState<Category | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const form = useZodForm(categoryInputSchema, {
    name: '',
    kind: 'expense' as CategoryKind,
    icon: null,
    color: DEFAULT_COLOR,
  });

  const resetForm = (): void => {
    form.reset({ name: '', kind: 'expense', icon: null, color: DEFAULT_COLOR });
    setEditing(null);
  };

  const save = form.submit(async (data) => {
    try {
      if (editing) await editCategory(editing.id, data);
      else await addCategory(data);
      notify(editing ? 'Categoría actualizada' : 'Categoría creada', 'success');
      resetForm();
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  });

  const confirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    try {
      await removeCategory(pendingDelete.id);
      notify('Categoría eliminada', 'success');
      if (editing?.id === pendingDelete.id) resetForm();
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <IonModal ref={modalRef} className="sheet-modal" isOpen={open} onIonModalDidDismiss={onDismiss} initialBreakpoint={1} breakpoints={[0, 1]}>
      <ModalHeader title="Administrar categorías" onClose={close} />
      <IonContent className="ion-padding form-sheet">
        <form onSubmit={save} className="mb-6">
          <p className="eyebrow mb-3">{editing ? 'Editar categoría' : 'Nueva categoría'}</p>
          <FormField label="Nombre" error={form.errors.name}>
            <IonInput
              fill="solid"
              placeholder="Ej. Transporte"
              value={form.values.name}
              onIonInput={(event) => form.setField('name', String(event.detail.value ?? ''))}
            />
          </FormField>
          <FormField label="Tipo">
            <AppSelect
              ariaLabel="Tipo de categoría"
              value={form.values.kind}
              options={KIND_OPTIONS}
              disabled={editing !== null}
              onChange={(kind) => form.setField('kind', kind as CategoryKind)}
            />
          </FormField>
          <div className="flex gap-2">
            <IonButton type="submit" size="small">{editing ? 'Guardar' : 'Agregar'}</IonButton>
            {editing ? <IonButton fill="clear" size="small" onClick={resetForm}>Cancelar</IonButton> : null}
          </div>
        </form>

        {(['income', 'expense'] as const).map((kind) => (
          <section key={kind} className="mb-5">
            <h3 className="divider-label">{kind === 'income' ? 'Ingresos' : 'Gastos'}</h3>
            <div className="surface-card px-5">
              {categories
                .filter((category) => category.kind === kind)
                .map((category) => (
                  <div key={category.id} className="detail-strip">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="legend-dot"
                        style={{ background: kind === 'income' ? 'var(--positive)' : 'var(--negative)' }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium">{category.name}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {category.isSystem ? 'Predeterminada' : 'Personalizada'}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <IonButton
                        fill="clear"
                        size="small"
                        onClick={() => {
                          setEditing(category);
                          form.reset({
                            name: category.name,
                            kind: category.kind,
                            icon: category.icon,
                            color: category.color ?? DEFAULT_COLOR,
                          });
                        }}
                        aria-label="Editar categoría"
                      >
                        <IonIcon icon={createOutline} slot="icon-only" />
                      </IonButton>
                      <IonButton
                        fill="clear"
                        size="small"
                        color="danger"
                        onClick={() => setPendingDelete(category)}
                        aria-label="Eliminar categoría"
                      >
                        <IonIcon icon={trashOutline} slot="icon-only" />
                      </IonButton>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </IonContent>
      <ConfirmDialog
        open={pendingDelete !== null}
        header="Eliminar categoría"
        message={`¿Eliminar «${pendingDelete?.name ?? ''}»?`}
        confirmLabel="Eliminar"
        dangerous
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </IonModal>
  );
}
