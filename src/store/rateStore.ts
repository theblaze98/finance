import { create } from 'zustand';
import { getRate, getRateHistory, setRate } from '@/services/rateService';
import type { ExchangeRate } from '@/types/finance';

interface RateState {
  rate: ExchangeRate | null;
  history: ExchangeRate[];
  load(): Promise<void>;
  update(value: string, note?: string | null): Promise<void>;
}

export const useRateStore = create<RateState>()((set, get) => ({
  rate: null,
  history: [],
  async load() {
    const [rate, history] = await Promise.all([getRate(), getRateHistory()]);
    set({ rate, history });
  },
  async update(value, note) {
    await setRate(value, note ?? null);
    await get().load();
  },
}));
