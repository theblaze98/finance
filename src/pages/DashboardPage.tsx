import { useEffect, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { cashOutline, eyeOffOutline, eyeOutline, receiptOutline } from 'ionicons/icons';
import { CurrencyAmount } from '@/components/CurrencyAmount';
import { QuickActions } from '@/components/QuickActions';
import { LoadingState } from '@/components/LoadingState';
import { TransactionRow } from '@/components/TransactionRow';
import { CategoryPie } from '@/features/dashboard/CategoryPie';
import { EquityChart } from '@/features/dashboard/EquityChart';
import { IncomeExpenseChart } from '@/features/dashboard/IncomeExpenseChart';
import { SummaryCards } from '@/features/dashboard/SummaryCards';
import { TransferFormModal } from '@/features/transfers/TransferFormModal';
import { TransactionFormModal } from '@/features/transactions/TransactionFormModal';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useTransferStore } from '@/store/transferStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import { useWalletStore } from '@/store/walletStore';
import { getDashboardData, type DashboardData } from '@/services/statsService';
import { displayAmount } from '@/services/moneyService';
import type { Currency, EditableTransactionType } from '@/types/finance';
import { formatMoney } from '@/utils/money';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<EditableTransactionType>('expense');
  const [transferOpen, setTransferOpen] = useState(false);

  const wallets = useWalletStore((state) => state.wallets);
  const transactions = useTransactionStore((state) => state.transactions);
  const transfers = useTransferStore((state) => state.transfers);
  const rate = useRateStore((state) => state.rate);
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.update);
  const hideAmounts = useUiStore((state) => state.hideAmounts);
  const toggleHideAmounts = useUiStore((state) => state.toggleHideAmounts);
  const notify = useUiStore((state) => state.notify);

  useEffect(() => {
    let active = true;
    const load = async (): Promise<void> => {
      setRefreshing(true);
      try {
        const result = await getDashboardData();
        if (active) setData(result);
      } catch (error) {
        if (active) notify(errorMessage(error), 'error');
      } finally {
        if (active) setRefreshing(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [wallets, transactions, transfers, rate, settings, notify]);

  const currency: Currency = settings?.displayCurrency ?? 'USD';
  const currentRate = rate?.usdToVes ?? '1';

  const changeCurrency = async (value: Currency): Promise<void> => {
    if (!settings || value === currency) return;
    try {
      await updateSettings({
        displayCurrency: value,
        defaultWalletCurrency: settings.defaultWalletCurrency,
        theme: settings.theme,
      });
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  };

  const openForm = (type: EditableTransactionType): void => {
    setFormType(type);
    setFormOpen(true);
  };

  const consolidated = data
    ? formatMoney(displayAmount(data.totals.usdMinor, 'USD', currency, currentRate), currency)
    : '';
  const heroClass = consolidated.length > 16 ? 'micro' : consolidated.length > 11 ? 'tight' : consolidated.length > 9 ? 'compact' : '';
  const activeWallets = data?.wallets.filter((wallet) => wallet.status === 'active') ?? [];

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Finanzas VE</IonTitle>
          <IonButton slot="end" fill="clear" onClick={toggleHideAmounts} aria-label={hideAmounts ? 'Mostrar saldos' : 'Ocultar saldos'}>
            <IonIcon icon={hideAmounts ? eyeOffOutline : eyeOutline} slot="icon-only" />
          </IonButton>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="page-container">
          {refreshing && data === null ? (
            <LoadingState label="Calculando tu patrimonio…" />
          ) : data ? (
            <div className="animate-in pb-8">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{greeting()}</p>
                  <h1 className="page-title">Tu patrimonio, sin ruido</h1>
                </div>
                <IonSegment
                  value={currency}
                  onIonChange={(event) => void changeCurrency(event.detail.value as Currency)}
                  className="w-[132px] shrink-0"
                  aria-label="Moneda de visualización"
                >
                  <IonSegmentButton value="USD"><span className="text-[11px]">USD</span></IonSegmentButton>
                  <IonSegmentButton value="VES"><span className="text-[11px]">VES</span></IonSegmentButton>
                </IonSegment>
              </div>

              <section className="balance-hero" aria-label="Patrimonio total">
                <div className="flex items-start justify-between gap-4">
                  <p className="eyebrow">Patrimonio total</p>
                  {refreshing ? <IonSpinner name="dots" className="mt-1" /> : null}
                </div>
                <div className={`hero-amount ${heroClass}`}>{hideAmounts ? '••••••' : consolidated}</div>
                <div className="hero-meta">
                  <span>1 USD = {data.rate} VES</span>
                  <span>{hideAmounts ? '••••••' : formatMoney(data.totals.vesMinor, 'VES')}</span>
                </div>
              </section>

              <QuickActions
                className="mt-4"
                onIncome={() => openForm('income')}
                onExpense={() => openForm('expense')}
                onTransfer={() => setTransferOpen(true)}
              />

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Resumen</h2>
                  <span className="eyebrow">Mes actual</span>
                </div>
                <SummaryCards
                  usdMinor={data.totals.usdMinor}
                  vesMinor={data.totals.vesMinor}
                  incomeMinor={data.monthly.incomeMinor}
                  expenseMinor={data.monthly.expenseMinor}
                  netMinor={data.monthly.netMinor}
                  displayCurrency={currency}
                  incomeCurrency={currency}
                  expenseCurrency={currency}
                />
              </section>

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Distribución de gastos</h2>
                  <span className="eyebrow">Categorías</span>
                </div>
                <div className="surface-card p-5">
                  <CategoryPie slices={data.categories} currency={currency} />
                  <div className="mt-3 space-y-2">
                    {data.categories.slice(0, 5).map((slice, index) => (
                      <div key={slice.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: `var(--chart-${(index % 6) + 1})` }}
                          />
                          <span className="text-[var(--text-secondary)]">{slice.name}</span>
                        </span>
                        <CurrencyAmount minor={slice.totalMinor} currency={currency} className="amount-primary" />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Ingresos vs. gastos</h2>
                  <span className="eyebrow">Últimos meses</span>
                </div>
                <div className="surface-card p-5">
                  <IncomeExpenseChart data={data.comparison} currency={currency} />
                  <div className="chart-legend">
                    <span className="chart-legend-item"><span className="legend-dot income" />Ingresos</span>
                    <span className="chart-legend-item"><span className="legend-dot expense" />Gastos</span>
                  </div>
                </div>
              </section>

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Evolución del patrimonio</h2>
                  <span className="eyebrow">Tendencia</span>
                </div>
                <div className="surface-card p-5">
                  <EquityChart data={data.equity} currency={currency} />
                </div>
              </section>

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Carteras</h2>
                  <span className="eyebrow">
                    {activeWallets.length} {activeWallets.length === 1 ? 'activa' : 'activas'}
                  </span>
                </div>
                <div className="surface-card px-5">
                  {activeWallets.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">Aún no hay carteras activas</p>
                  ) : (
                    activeWallets.map((wallet) => (
                      <div key={wallet.id} className="wallet-row flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="transaction-icon">
                            <IonIcon icon={wallet.currency === 'USD' ? cashOutline : receiptOutline} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="wallet-row-name">{wallet.name}</h3>
                            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">{wallet.currency}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <CurrencyAmount minor={wallet.balanceMinor} currency={wallet.currency} className="wallet-row-balance" />
                          <div className="amount-secondary mt-1">
                            {hideAmounts
                              ? '••••••'
                              : formatMoney(
                                  displayAmount(wallet.balanceMinor, wallet.currency, currency, currentRate),
                                  currency,
                                )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="mt-7">
                <div className="section-heading">
                  <h2 className="section-title">Últimos movimientos</h2>
                  <span className="eyebrow">Recientes</span>
                </div>
                {data.recent.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--text-muted)]">Aún no hay movimientos</p>
                ) : (
                  data.recent.map((transaction) => (
                    <TransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      displayCurrency={currency}
                      rate={currentRate}
                    />
                  ))
                )}
              </section>
            </div>
          ) : null}
        </div>
      </IonContent>
      <TransactionFormModal
        key={`dashboard-${formType}`}
        open={formOpen}
        defaultType={formType}
        onDismiss={() => setFormOpen(false)}
      />
      <TransferFormModal open={transferOpen} onDismiss={() => setTransferOpen(false)} />
    </IonPage>
  );
}
