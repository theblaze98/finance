import { create } from 'zustand';
import { EMPTY_FILTER } from '@/repositories/transactionRepository';
import {
  createTransaction,
  editTransaction,
  getTransactions,
  removeTransaction,
} from '@/services/transactionService';
import type { TransactionInput } from '@/schemas/finance';
import type { TransactionFilter, TransactionWithDetails } from '@/types/finance';
import { useWalletStore } from '@/store/walletStore';

interface TransactionState {
  transactions: TransactionWithDetails[];
  filter: TransactionFilter;
  loading: boolean;
  load(): Promise<void>;
  setFilter(patch: Partial<TransactionFilter>): Promise<void>;
  resetFilter(): Promise<void>;
  create(input: TransactionInput): Promise<void>;
  edit(id: string, input: TransactionInput): Promise<void>;
  remove(id: string): Promise<void>;
}

async function refresh(): Promise<TransactionWithDetails[]> {
  const [transactions] = await Promise.all([
    getTransactions(useTransactionStore.getState().filter),
    useWalletStore.getState().load(),
  ]);
  return transactions;
}

export const useTransactionStore = create<TransactionState>()((set, get) => ({
  transactions: [],
  filter: EMPTY_FILTER,
  loading: false,
  async load() {
    set({ loading: true });
    try {
      set({ transactions: await refresh(), loading: false });
    } catch {
      set({ loading: false });
      throw new Error('No se pudo cargar el historial');
    }
  },
  async setFilter(patch) {
    set({ filter: { ...get().filter, ...patch } });
    await get().load();
  },
  async resetFilter() {
    set({ filter: EMPTY_FILTER });
    await get().load();
  },
  async create(input) {
    await createTransaction(input);
    await get().load();
  },
  async edit(id, input) {
    await editTransaction(id, input);
    await get().load();
  },
  async remove(id) {
    await removeTransaction(id);
    await get().load();
  },
}));
