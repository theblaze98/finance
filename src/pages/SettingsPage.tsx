import { useEffect, useRef, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { downloadOutline, folderOpenOutline, settingsOutline } from 'ionicons/icons';
import { AppSelect, type AppSelectOption } from '@/components/AppSelect';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CategoryManagerModal } from '@/features/settings/CategoryManagerModal';
import { exportBackup, importBackup, resetApp } from '@/services/backupService';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useTransferStore } from '@/store/transferStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { Currency, ThemeMode } from '@/types/finance';

const CURRENCY_OPTIONS: AppSelectOption<string>[] = [
  { value: 'USD', label: 'USD', description: 'Dólar estadounidense' },
  { value: 'VES', label: 'VES', description: 'Bolívar venezolano' },
];

export function SettingsPage() {
  const { rate, history, update, load: loadRate } = useRateStore();
  const { settings, update: updateSettings, load: loadSettings } = useSettingsStore();
  const notify = useUiStore((state) => state.notify);
  const hideAmounts = useUiStore((state) => state.hideAmounts);
  const toggleHideAmounts = useUiStore((state) => state.toggleHideAmounts);
  const [rateValue, setRateValue] = useState('');
  const [rateNote, setRateNote] = useState<string | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [exportedJson, setExportedJson] = useState('');
  const [importText, setImportText] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (rate) setRateValue(rate.usdToVes);
  }, [rate?.id, rate?.usdToVes]);

  const reloadAll = async (): Promise<void> => {
    await Promise.all([
      loadRate(),
      loadSettings(),
      useWalletStore.getState().load(),
      useTransactionStore.getState().load(),
      useTransferStore.getState().load(),
    ]);
  };

  const saveRate = async (): Promise<void> => {
    try {
      await update(rateValue, rateNote);
      notify('Tasa actualizada. Los registros históricos no se modificaron.', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const changeSetting = async (patch: Partial<{ displayCurrency: Currency; defaultWalletCurrency: Currency; theme: ThemeMode }>): Promise<void> => {
    if (!settings) return;
    try {
      await updateSettings({
        displayCurrency: patch.displayCurrency ?? settings.displayCurrency,
        defaultWalletCurrency: patch.defaultWalletCurrency ?? settings.defaultWalletCurrency,
        theme: patch.theme ?? settings.theme,
      });
      notify('Preferencia guardada', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const doExport = async (): Promise<void> => {
    try {
      const json = await exportBackup();
      setExportedJson(json);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `finanzas-ve-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      notify('Copia de seguridad exportada', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const doImport = async (json: string): Promise<void> => {
    try {
      await importBackup(json);
      await reloadAll();
      notify('Copia restaurada y verificada', 'success');
      setImportText('');
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const doReset = async (): Promise<void> => {
    try {
      await resetApp();
      await reloadAll();
      notify('Aplicación restablecida', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setResetOpen(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Ajustes</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="page-container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Preferencias</p>
              <h1 className="page-title">Ajustes</h1>
            </div>
            <span className="chip">100 % offline</span>
          </div>

          <section className="settings-section">
            <h2 className="settings-title">Tasa de cambio manual</h2>
            <p className="settings-note">
              Nunca se consultan tasas externas. Vigente: 1 USD = {rate?.usdToVes ?? '—'} VES.
            </p>
            <div className="mt-5 flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <FieldLabel label="Valor de 1 USD" />
                <IonInput
                  fill="solid"
                  inputmode="decimal"
                  value={rateValue}
                  onIonInput={(event) => setRateValue(String(event.detail.value ?? ''))}
                />
              </div>
              <IonButton size="small" onClick={() => void saveRate()}>Guardar</IonButton>
            </div>
            <div className="mt-4">
              <FieldLabel label="Nota (opcional)" />
              <IonInput
                fill="solid"
                placeholder="Motivo del cambio"
                value={rateNote ?? ''}
                onIonInput={(event) => {
                  const value = String(event.detail.value ?? '');
                  setRateNote(value.trim() === '' ? null : value);
                }}
              />
            </div>
            {history.length > 1 ? (
              <div className="mt-6">
                <p className="eyebrow mb-3">Historial</p>
                {history.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="detail-strip">
                    <span>1 USD = {entry.usdToVes} VES</span>
                    <span>{new Date(entry.effectiveAt).toLocaleDateString('es-VE')}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="settings-section">
            <h2 className="settings-title">Apariencia y moneda</h2>
            <div className="settings-row">
              <div>
                <p className="settings-label">Moneda de visualización</p>
                <p className="settings-value">Aplica a resúmenes y estadísticas</p>
              </div>
              <IonSegment
                value={settings?.displayCurrency ?? 'USD'}
                onIonChange={(event) => void changeSetting({ displayCurrency: event.detail.value as Currency })}
                className="w-[142px] shrink-0"
                aria-label="Moneda de visualización"
              >
                <IonSegmentButton value="USD"><span className="text-[11px]">USD</span></IonSegmentButton>
                <IonSegmentButton value="VES"><span className="text-[11px]">VES</span></IonSegmentButton>
              </IonSegment>
            </div>
            <div className="settings-row">
              <div>
                <p className="settings-label">Moneda para nuevas carteras</p>
                <p className="settings-value">Se usa al crear una cartera</p>
              </div>
              <AppSelect
                className="settings-select"
                ariaLabel="Moneda predeterminada"
                value={settings?.defaultWalletCurrency ?? 'USD'}
                options={CURRENCY_OPTIONS}
                onChange={(value) => void changeSetting({ defaultWalletCurrency: value as Currency })}
              />
            </div>
            <div className="settings-row">
              <div>
                <p className="settings-label">Tema</p>
                <p className="settings-value">Oscuro es el predeterminado</p>
              </div>
              <IonSegment
                value={settings?.theme ?? 'dark'}
                onIonChange={(event) => void changeSetting({ theme: event.detail.value as ThemeMode })}
                className="w-[200px] shrink-0"
                aria-label="Tema"
              >
                <IonSegmentButton value="dark"><span className="text-[11px]">Oscuro</span></IonSegmentButton>
                <IonSegmentButton value="light"><span className="text-[11px]">Claro</span></IonSegmentButton>
                <IonSegmentButton value="system"><span className="text-[11px]">Sistema</span></IonSegmentButton>
              </IonSegment>
            </div>
            <div className="settings-row">
              <div>
                <p className="settings-label">Ocultar saldos</p>
                <p className="settings-value">Enmascara los importes en todas las pantallas</p>
              </div>
              <IonButton fill="outline" size="small" onClick={toggleHideAmounts}>
                {hideAmounts ? 'Mostrar' : 'Ocultar'}
              </IonButton>
            </div>
          </section>

          <section className="settings-section">
            <h2 className="settings-title">Categorías</h2>
            <p className="settings-note">Personaliza las categorías de ingresos y gastos.</p>
            <IonButton fill="outline" size="small" className="mt-5" onClick={() => setCategoriesOpen(true)}>
              <IonIcon icon={settingsOutline} slot="start" />
              Administrar categorías
            </IonButton>
          </section>

          <section className="settings-section">
            <h2 className="settings-title">Copias de seguridad</h2>
            <p className="settings-note">Los datos nunca salen del dispositivo. Guarda el JSON donde prefieras.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <IonButton fill="outline" size="small" onClick={() => void doExport()}>
                <IonIcon icon={downloadOutline} slot="start" />
                Exportar datos
              </IonButton>
              <IonButton fill="outline" size="small" onClick={() => fileInput.current?.click()}>
                <IonIcon icon={folderOpenOutline} slot="start" />
                Importar archivo
              </IonButton>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void file.text().then((text) => doImport(text));
                event.target.value = '';
              }}
            />
            <div className="mt-5">
              <FieldLabel label="O pega aquí un JSON de copia" />
              <IonTextarea
                fill="solid"
                placeholder="JSON de copia"
                rows={3}
                value={importText}
                onIonInput={(event) => setImportText(String(event.detail.value ?? ''))}
              />
              <IonButton
                fill="clear"
                size="small"
                disabled={importText.trim() === ''}
                onClick={() => void doImport(importText)}
              >
                Restaurar desde texto
              </IonButton>
            </div>
            {exportedJson ? (
              <details className="mt-2 text-[11px]">
                <summary className="cursor-pointer text-[var(--text-muted)]">Ver JSON exportado</summary>
                <pre className="max-h-40 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2 text-[10px]">
                  {exportedJson}
                </pre>
              </details>
            ) : null}
          </section>

          <section className="settings-section !border-[var(--negative)]">
            <h2 className="settings-title value-negative">Zona peligrosa</h2>
            <p className="settings-note">
              Restablece carteras, movimientos, categorías y tasa a los valores iniciales.
            </p>
            <IonButton fill="outline" color="danger" size="small" className="mt-5" onClick={() => setResetOpen(true)}>
              Restablecer aplicación
            </IonButton>
          </section>

          <p className="py-8 text-center text-[11px] text-[var(--text-muted)]">
            Finanzas VE · 100 % offline · Datos guardados en SQLite local
          </p>
        </div>
      </IonContent>

      <CategoryManagerModal open={categoriesOpen} onDismiss={() => setCategoriesOpen(false)} />
      <ConfirmDialog
        open={resetOpen}
        header="Restablecer aplicación"
        message="Se eliminarán todos los datos locales. Esta acción no se puede deshacer a menos que tengas una copia de seguridad."
        confirmLabel="Restablecer"
        dangerous
        onConfirm={() => void doReset()}
        onCancel={() => setResetOpen(false)}
      />
    </IonPage>
  );
}

function FieldLabel({ label }: { label: string }) {
  return (
    <label className="field-label">
      {label}
    </label>
  );
}
