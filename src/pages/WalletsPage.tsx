import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  addOutline,
  archiveOutline,
  checkmarkCircleOutline,
  createOutline,
  trashOutline,
  walletOutline,
} from 'ionicons/icons';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CurrencyAmount } from '@/components/CurrencyAmount';
import { EmptyState } from '@/components/EmptyState';
import { AdjustBalanceModal } from '@/features/wallets/AdjustBalanceModal';
import { WalletFormModal } from '@/features/wallets/WalletFormModal';
import { displayAmount } from '@/services/moneyService';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { WalletWithBalance } from '@/types/finance';
import { formatMoney } from '@/utils/money';

export function WalletsPage() {
  const { wallets, archive, remove } = useWalletStore();
  const rate = useRateStore((state) => state.rate);
  const settings = useSettingsStore((state) => state.settings);
  const hideAmounts = useUiStore((state) => state.hideAmounts);
  const notify = useUiStore((state) => state.notify);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WalletWithBalance | null>(null);
  const [adjusting, setAdjusting] = useState<WalletWithBalance | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WalletWithBalance | null>(null);

  const display = settings?.displayCurrency ?? 'USD';
  const currentRate = rate?.usdToVes ?? '1';
  const active = wallets.filter((wallet) => wallet.status === 'active');
  const archived = wallets.filter((wallet) => wallet.status === 'archived');

  const totalDisplayMinor = active.reduce(
    (sum, wallet) => sum + displayAmount(wallet.balanceMinor, wallet.currency, display, currentRate),
    0,
  );
  const distribution = active.map((wallet) => ({
    id: wallet.id,
    name: wallet.name,
    value: Math.abs(displayAmount(wallet.balanceMinor, wallet.currency, display, currentRate)),
  }));
  const distributionTotal = distribution.reduce((sum, item) => sum + item.value, 0);

  const openNew = (): void => {
    setEditing(null);
    setFormOpen(true);
  };

  const doArchive = async (wallet: WalletWithBalance): Promise<void> => {
    try {
      await archive(wallet.id, wallet.status === 'active');
      notify(wallet.status === 'active' ? 'Cartera archivada' : 'Cartera activada', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const doDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    try {
      await remove(pendingDelete.id);
      notify('Cartera eliminada', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setPendingDelete(null);
    }
  };

  const renderWallet = (wallet: WalletWithBalance) => (
    <div key={wallet.id} className="wallet-row">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="transaction-icon">
            <IonIcon icon={walletOutline} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="wallet-row-name">{wallet.name}</h3>
              {wallet.status === 'archived' ? <span className="chip">Archivada</span> : null}
            </div>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">
              {wallet.currency} · Creada el {new Date(wallet.createdAt).toLocaleDateString('es-VE')}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <CurrencyAmount minor={wallet.balanceMinor} currency={wallet.currency} className="wallet-row-balance" />
          <div className="amount-secondary mt-1">
            {hideAmounts
              ? '••••••'
              : formatMoney(displayAmount(wallet.balanceMinor, wallet.currency, display, currentRate), display)}
          </div>
        </div>
      </div>
      <div className="wallet-actions">
        <button type="button" className="action-link" onClick={() => { setEditing(wallet); setFormOpen(true); }}>
          <IonIcon icon={createOutline} />Editar
        </button>
        <button
          type="button"
          className="action-link"
          onClick={() => setAdjusting(wallet)}
          disabled={wallet.status === 'archived'}
        >
          Ajustar saldo
        </button>
        <button type="button" className="action-link" onClick={() => void doArchive(wallet)}>
          <IonIcon icon={wallet.status === 'active' ? archiveOutline : checkmarkCircleOutline} />
          {wallet.status === 'active' ? 'Archivar' : 'Activar'}
        </button>
        <button type="button" className="action-link danger" onClick={() => setPendingDelete(wallet)}>
          <IonIcon icon={trashOutline} />Eliminar
        </button>
      </div>
    </div>
  );

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Carteras</IonTitle>
          <IonButton slot="end" fill="clear" onClick={openNew}>
            <IonIcon icon={addOutline} slot="start" />
            Nueva
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="page-container">
          {wallets.length === 0 ? (
            <EmptyState
              icon={walletOutline}
              title="Sin carteras"
              description="Crea tu primera cartera para empezar a registrar movimientos."
              actionLabel="Nueva cartera"
              onAction={openNew}
            />
          ) : (
            <div className="pb-8">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Resumen</p>
                  <h1 className="page-title">Tus carteras</h1>
                </div>
                <span className="chip tabular-nums">
                  {active.length} {active.length === 1 ? 'activa' : 'activas'}
                </span>
              </div>

              <div className="wallet-summary">
                <p className="eyebrow">Saldo consolidado · {display}</p>
                <div className="wallet-summary-value">
                  <CurrencyAmount minor={totalDisplayMinor} currency={display} />
                </div>
                {distribution.length > 0 ? (
                  <>
                    <div className="distribution-bar mt-4" aria-label="Distribución de carteras">
                      {distribution.map((item, index) => (
                        <span
                          key={item.id}
                          className="distribution-segment"
                          style={{
                            width: `${distributionTotal > 0 ? (item.value / distributionTotal) * 100 : 100 / distribution.length}%`,
                            background: `var(--chart-${(index % 6) + 1})`,
                          }}
                          title={item.name}
                        />
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                      {distribution.map((item, index) => (
                        <span key={item.id} className="chart-legend-item">
                          <span
                            className="legend-dot"
                            style={{ background: `var(--chart-${(index % 6) + 1})` }}
                          />
                          {item.name}
                        </span>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>

              <section className="mt-8">
                <h2 className="divider-label">Activas</h2>
                <div className="surface-card px-5">
                  {active.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">No hay carteras activas</p>
                  ) : (
                    active.map(renderWallet)
                  )}
                </div>
              </section>

              {archived.length > 0 ? (
                <section className="mt-8">
                  <h2 className="divider-label">Archivadas</h2>
                  <div className="surface-card px-5">{archived.map(renderWallet)}</div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </IonContent>

      <WalletFormModal
        key={`wallet-${editing?.id ?? 'new'}`}
        open={formOpen}
        wallet={editing ?? undefined}
        onDismiss={() => setFormOpen(false)}
      />
      <AdjustBalanceModal
        key={`adjust-${adjusting?.id ?? 'none'}`}
        open={adjusting !== null}
        wallet={adjusting}
        onDismiss={() => setAdjusting(null)}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        header="Eliminar cartera"
        message={`¿Eliminar «${pendingDelete?.name ?? ''}»? Solo se permite si no tiene movimientos; de lo contrario, archívala.`}
        confirmLabel="Eliminar"
        dangerous
        onConfirm={() => void doDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </IonPage>
  );
}
