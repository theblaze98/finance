import { create } from 'zustand';
import { getTransfers, createTransfer, removeTransfer } from '@/services/transferService';
import type { TransferInput } from '@/schemas/finance';
import type { Transfer } from '@/types/finance';
import { useWalletStore } from '@/store/walletStore';
import { useTransactionStore } from '@/store/transactionStore';

interface TransferState {
  transfers: Transfer[];
  load(): Promise<void>;
  create(input: TransferInput): Promise<void>;
  remove(id: string): Promise<void>;
}

async function refreshRelated(): Promise<void> {
  await Promise.all([useWalletStore.getState().load(), useTransactionStore.getState().load()]);
}

export const useTransferStore = create<TransferState>()((set, get) => ({
  transfers: [],
  async load() {
    set({ transfers: await getTransfers() });
  },
  async create(input) {
    await createTransfer(input);
    await Promise.all([get().load(), refreshRelated()]);
  },
  async remove(id) {
    await removeTransfer(id);
    await Promise.all([get().load(), refreshRelated()]);
  },
}));
