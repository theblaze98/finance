import { useMemo, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { chevronDownOutline, receiptOutline, trashOutline } from 'ionicons/icons';
import { AppDatePicker } from '@/components/AppDatePicker';
import { AppSelect, type AppSelectOption } from '@/components/AppSelect';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { LoadingState } from '@/components/LoadingState';
import { QuickActions } from '@/components/QuickActions';
import { TransactionRow } from '@/components/TransactionRow';
import { TransactionFormModal } from '@/features/transactions/TransactionFormModal';
import { TransferFormModal } from '@/features/transfers/TransferFormModal';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import type { EditableTransactionType, TransactionType, TransactionWithDetails } from '@/types/finance';
import { dayKey, formatDayHeading } from '@/utils/dates';

const TYPE_OPTIONS: Array<{ value: TransactionType | 'all' | 'non_transfer'; label: string }> = [
  { value: 'all', label: 'Todos los tipos' },
  { value: 'non_transfer', label: 'Sin transferencias' },
  { value: 'income', label: 'Ingresos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'adjustment', label: 'Ajustes' },
  { value: 'transfer_out', label: 'Transferencias enviadas' },
  { value: 'transfer_in', label: 'Transferencias recibidas' },
];

export function TransactionsPage() {
  const { transactions, filter, setFilter, resetFilter, loading, remove } = useTransactionStore();
  const wallets = useWalletStore((state) => state.wallets);
  const categories = useSettingsStore((state) => state.categories);
  const settings = useSettingsStore((state) => state.settings);
  const rate = useRateStore((state) => state.rate);
  const notify = useUiStore((state) => state.notify);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<EditableTransactionType>('expense');
  const [editing, setEditing] = useState<TransactionWithDetails | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<TransactionWithDetails | null>(null);

  const grouped = useMemo(() => {
    const groups = new Map<string, TransactionWithDetails[]>();
    for (const transaction of transactions) {
      const key = dayKey(transaction.occurredAt);
      const group = groups.get(key) ?? [];
      group.push(transaction);
      groups.set(key, group);
    }
    return Array.from(groups.entries());
  }, [transactions]);

  const walletFilterOptions: AppSelectOption<string>[] = [
    { value: 'all', label: 'Todas' },
    ...wallets.map((wallet) => ({ value: wallet.id, label: wallet.name })),
  ];
  const categoryFilterOptions: AppSelectOption<string>[] = [
    { value: 'all', label: 'Todas' },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];

  const activeFilters = [
    filter.search.trim() !== '',
    filter.type !== 'all',
    filter.walletId !== 'all',
    filter.categoryId !== 'all',
    filter.fromDate !== null,
    filter.toDate !== null,
  ].filter(Boolean).length;

  const openForm = (type: EditableTransactionType, transaction?: TransactionWithDetails): void => {
    setFormType(type);
    setEditing(transaction ?? null);
    setFormOpen(true);
  };

  const confirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    try {
      await remove(pendingDelete.id);
      notify('Movimiento eliminado', 'success');
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Movimientos</IonTitle>
          {activeFilters > 0 ? (
            <IonButton slot="end" fill="clear" onClick={() => void resetFilter()}>
              Limpiar ({activeFilters})
            </IonButton>
          ) : null}
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="page-container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Historial</p>
              <h1 className="page-title">Tus movimientos</h1>
            </div>
            <span className="chip tabular-nums">
              {transactions.length} {transactions.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          <QuickActions
            className="mb-5"
            onIncome={() => openForm('income')}
            onExpense={() => openForm('expense')}
            onTransfer={() => setTransferOpen(true)}
          />

          <IonSearchbar
            value={filter.search}
            placeholder="Buscar por descripción o notas"
            onIonInput={(event) => void setFilter({ search: String(event.detail.value ?? '') })}
            className="!px-0"
          />

          <div className="mt-4">
            <button
              type="button"
              className="filter-toggle"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
            >
              <span>Filtros {activeFilters > 0 ? `· ${activeFilters}` : ''}</span>
              <IonIcon
                icon={chevronDownOutline}
                style={{ transform: filtersOpen ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }}
              />
            </button>
            {filtersOpen ? (
              <div className="filter-panel">
                <div className="filter-grid">
                  <AppSelect
                    label="Tipo"
                    ariaLabel="Tipo de movimiento"
                    value={filter.type}
                    options={TYPE_OPTIONS}
                    onChange={(value) => void setFilter({ type: value as typeof filter.type })}
                    searchable
                  />
                  <AppSelect
                    label="Cartera"
                    ariaLabel="Cartera"
                    value={filter.walletId}
                    options={walletFilterOptions}
                    onChange={(walletId) => void setFilter({ walletId })}
                    searchable
                  />
                  <AppSelect
                    label="Categoría"
                    ariaLabel="Categoría"
                    value={filter.categoryId}
                    options={categoryFilterOptions}
                    onChange={(categoryId) => void setFilter({ categoryId })}
                    searchable
                  />
                  <div className="col-span-2 grid grid-cols-2 gap-3">
                    <AppDatePicker
                      label="Desde"
                      ariaLabel="Fecha desde"
                      dateOnly
                      value={filter.fromDate ?? ''}
                      onChange={(fromDate) => void setFilter({ fromDate: fromDate || null })}
                    />
                    <AppDatePicker
                      label="Hasta"
                      ariaLabel="Fecha hasta"
                      dateOnly
                      value={filter.toDate ?? ''}
                      onChange={(toDate) => void setFilter({ toDate: toDate || null })}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {loading && transactions.length === 0 ? (
            <LoadingState />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={receiptOutline}
              title="Sin movimientos"
              description="Registra tu primer ingreso o gasto para empezar a ver tu historial."
              actionLabel="Nuevo movimiento"
              onAction={() => openForm('expense')}
            />
          ) : (
            <div className="pb-8">
              {grouped.map(([key, group]) => (
                <section key={key} className="mb-5">
                  <h2 className="divider-label">{formatDayHeading(group[0]?.occurredAt ?? key)}</h2>
                  {group.map((transaction) => (
                    <div key={transaction.id} className="flex items-center gap-1">
                      <div className="min-w-0 flex-1">
                        <TransactionRow
                          transaction={transaction}
                          displayCurrency={settings?.displayCurrency ?? 'USD'}
                          rate={rate?.usdToVes ?? '1'}
                          onClick={() => {
                            if (transaction.transferId === null) {
                              const type: EditableTransactionType =
                                transaction.type === 'income' || transaction.type === 'expense'
                                  ? transaction.type
                                  : 'adjustment';
                              openForm(type, transaction);
                            } else {
                              notify('Este movimiento pertenece a una transferencia', 'info');
                            }
                          }}
                        />
                      </div>
                      {transaction.transferId === null ? (
                        <IonButton
                          fill="clear"
                          color="danger"
                          aria-label="Eliminar movimiento"
                          onClick={() => setPendingDelete(transaction)}
                        >
                          <IonIcon icon={trashOutline} slot="icon-only" />
                        </IonButton>
                      ) : null}
                    </div>
                  ))}
                </section>
              ))}
            </div>
          )}
        </div>
      </IonContent>

      <TransactionFormModal
        key={`tx-${editing?.id ?? 'new'}-${formType}`}
        open={formOpen}
        transaction={editing ?? undefined}
        defaultType={formType}
        onDismiss={() => setFormOpen(false)}
      />
      <TransferFormModal open={transferOpen} onDismiss={() => setTransferOpen(false)} />
      <ConfirmDialog
        open={pendingDelete !== null}
        header="Eliminar movimiento"
        message={`¿Eliminar «${pendingDelete?.description ?? ''}»? El saldo se recalculará automáticamente.`}
        confirmLabel="Eliminar"
        dangerous
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </IonPage>
  );
}
