import { create } from 'zustand';
import {
  adjustWalletBalance,
  archiveWallet,
  createWallet,
  editWallet,
  listWallets,
  removeWallet,
} from '@/services/walletService';
import type { WalletInput } from '@/schemas/finance';
import type { WalletWithBalance } from '@/types/finance';

interface WalletState {
  wallets: WalletWithBalance[];
  loading: boolean;
  load(): Promise<void>;
  create(input: WalletInput): Promise<void>;
  edit(id: string, input: WalletInput): Promise<void>;
  archive(id: string, archived: boolean): Promise<void>;
  remove(id: string): Promise<void>;
  adjust(id: string, targetMinor: number, description: string): Promise<void>;
}

export const useWalletStore = create<WalletState>()((set, get) => ({
  wallets: [],
  loading: false,
  async load() {
    set({ loading: true });
    try {
      set({ wallets: await listWallets(), loading: false });
    } catch {
      set({ loading: false });
      throw new Error('No se pudieron cargar las carteras');
    }
  },
  async create(input) {
    await createWallet(input);
    await get().load();
  },
  async edit(id, input) {
    await editWallet(id, input);
    await get().load();
  },
  async archive(id, archived) {
    await archiveWallet(id, archived);
    await get().load();
  },
  async remove(id) {
    await removeWallet(id);
    await get().load();
  },
  async adjust(id, targetMinor, description) {
    await adjustWalletBalance(id, targetMinor, description);
    await get().load();
  },
}));
