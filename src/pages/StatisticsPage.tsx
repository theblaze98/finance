import { useEffect, useState } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { CurrencyAmount } from '@/components/CurrencyAmount';
import { LoadingState } from '@/components/LoadingState';
import { EquityChart } from '@/features/dashboard/EquityChart';
import { CategoryPie } from '@/features/dashboard/CategoryPie';
import { IncomeExpenseChart } from '@/features/dashboard/IncomeExpenseChart';
import {
  getCategoryBreakdown,
  getEquityPoints,
  getGroupedSummaries,
  getPeriodSummary,
  type GroupedSummary,
} from '@/services/statsService';
import type { CategorySlice, EquityPoint, PeriodTotals } from '@/types/finance';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useWalletStore } from '@/store/walletStore';
import { errorMessage, useUiStore } from '@/store/uiStore';
import { endOfMonthIso, startOfMonthIso } from '@/utils/dates';

type Period = 'day' | 'week' | 'month';

export function StatisticsPage() {
  const [period, setPeriod] = useState<Period>('month');
  const [summaries, setSummaries] = useState<GroupedSummary[]>([]);
  const [categories, setCategories] = useState<CategorySlice[]>([]);
  const [totals, setTotals] = useState<PeriodTotals | null>(null);
  const [equity, setEquity] = useState<EquityPoint[]>([]);
  const [loading, setLoading] = useState(true);

  const transactions = useTransactionStore((state) => state.transactions);
  const wallets = useWalletStore((state) => state.wallets);
  const rate = useRateStore((state) => state.rate);
  const settings = useSettingsStore((state) => state.settings);
  const notify = useUiStore((state) => state.notify);
  const display = settings?.displayCurrency ?? 'USD';

  useEffect(() => {
    let active = true;
    const load = async (): Promise<void> => {
      setLoading(true);
      try {
        const [grouped, slices, monthTotals, equityPoints] = await Promise.all([
          getGroupedSummaries(period),
          getCategoryBreakdown(startOfMonthIso(), endOfMonthIso()),
          getPeriodSummary(startOfMonthIso(), endOfMonthIso()),
          getEquityPoints(),
        ]);
        if (active) {
          setSummaries(grouped);
          setCategories(slices);
          setTotals(monthTotals);
          setEquity(equityPoints);
        }
      } catch (error) {
        if (active) notify(errorMessage(error), 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [period, transactions, wallets, rate, settings, notify]);

  const comparison = summaries.map((summary) => ({
    label: summary.label,
    key: summary.key,
    incomeMinor: summary.incomeMinor,
    expenseMinor: summary.expenseMinor,
  }));

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Estadísticas</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <div className="page-container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Análisis</p>
              <h1 className="page-title">Tu dinero en perspectiva</h1>
            </div>
          </div>

          <IonSegment
            value={period}
            onIonChange={(event) => setPeriod(event.detail.value as Period)}
            className="mb-8"
            aria-label="Agrupación temporal"
          >
            <IonSegmentButton value="day"><span className="text-[11px]">Días</span></IonSegmentButton>
            <IonSegmentButton value="week"><span className="text-[11px]">Semanas</span></IonSegmentButton>
            <IonSegmentButton value="month"><span className="text-[11px]">Meses</span></IonSegmentButton>
          </IonSegment>

          {loading && totals === null ? (
            <LoadingState label="Calculando estadísticas…" />
          ) : (
            <div className="animate-in pb-8">
              {totals ? (
                <section>
                  <div className="section-heading">
                    <h2 className="section-title">Balance mensual</h2>
                    <span className="eyebrow">{display}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="metric-card !p-5">
                      <div className="metric-label">Ingresos</div>
                      <div className="amount-primary value-positive mt-2 block !text-[12px]">
                        <CurrencyAmount minor={totals.incomeMinor} currency={display} />
                      </div>
                    </div>
                    <div className="metric-card !p-5">
                      <div className="metric-label">Gastos</div>
                      <div className="amount-primary value-negative mt-2 block !text-[12px]">
                        <CurrencyAmount minor={totals.expenseMinor} currency={display} />
                      </div>
                    </div>
                    <div className="metric-card !p-5">
                      <div className="metric-label">Neto</div>
                      <div className="amount-primary mt-2 block !text-[12px]">
                        <CurrencyAmount minor={totals.netMinor} currency={display} showSign />
                      </div>
                    </div>
                  </div>
                </section>
              ) : null}

              <section className="mt-8">
                <div className="section-heading">
                  <h2 className="section-title">Ingresos frente a gastos</h2>
                  <span className="eyebrow">Por {period === 'day' ? 'día' : period === 'week' ? 'semana' : 'mes'}</span>
                </div>
                <div className="surface-card p-5">
                  <IncomeExpenseChart data={comparison} currency={display} />
                  <div className="chart-legend">
                    <span className="chart-legend-item"><span className="legend-dot income" />Ingresos</span>
                    <span className="chart-legend-item"><span className="legend-dot expense" />Gastos</span>
                  </div>
                </div>
              </section>

              <section className="mt-8">
                <div className="section-heading">
                  <h2 className="section-title">Distribución por categoría</h2>
                  <span className="eyebrow">Mes actual</span>
                </div>
                <div className="surface-card p-5">
                  <CategoryPie slices={categories} currency={display} />
                  {categories.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {categories.slice(0, 6).map((slice, index) => (
                        <div key={slice.name} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2">
                            <span
                              className="legend-dot"
                              style={{ background: `var(--chart-${(index % 6) + 1})` }}
                            />
                            <span className="text-[var(--text-secondary)]">{slice.name}</span>
                          </span>
                          <CurrencyAmount minor={slice.totalMinor} currency={display} className="amount-primary" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </section>

              <section className="mt-8">
                <div className="section-heading">
                  <h2 className="section-title">Evolución del patrimonio</h2>
                  <span className="eyebrow">6 meses</span>
                </div>
                <div className="surface-card p-5">
                  <EquityChart data={equity} currency={display} />
                </div>
              </section>

              <section className="mt-8">
                <div className="section-heading">
                  <h2 className="section-title">Resúmenes</h2>
                  <span className="eyebrow">
                    {summaries.length} {summaries.length === 1 ? 'período' : 'períodos'}
                  </span>
                </div>
                <div className="surface-card px-5">
                  {summaries.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">Sin datos para este período</p>
                  ) : (
                    summaries.map((summary) => (
                      <div key={summary.key} className="detail-strip">
                        <div>
                          <div className="text-[12px] font-medium">{summary.label}</div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {summary.count} {summary.count === 1 ? 'movimiento' : 'movimientos'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="value-positive text-[11px]">
                            <CurrencyAmount minor={summary.incomeMinor} currency={display} showSign />
                          </div>
                          <div className="value-negative text-[11px]">
                            − <CurrencyAmount minor={summary.expenseMinor} currency={display} />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
}
