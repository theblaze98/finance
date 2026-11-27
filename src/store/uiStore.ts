import { create } from 'zustand';
import type { ThemeMode } from '@/types/finance';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface UiState {
  theme: ThemeMode;
  hideAmounts: boolean;
  toast: ToastMessage | null;
  busy: boolean;
  setTheme(theme: ThemeMode): void;
  toggleHideAmounts(): void;
  notify(message: string, tone?: ToastTone): void;
  dismissToast(): void;
  setBusy(busy: boolean): void;
}

let nextToastId = 1;

export const useUiStore = create<UiState>()((set) => ({
  theme: 'dark',
  hideAmounts: false,
  toast: null,
  busy: false,
  setTheme: (theme) => set({ theme }),
  toggleHideAmounts: () => set((state) => ({ hideAmounts: !state.hideAmounts })),
  notify: (message, tone = 'info') => set({ toast: { id: nextToastId++, message, tone } }),
  dismissToast: () => set({ toast: null }),
  setBusy: (busy) => set({ busy }),
}));

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado';
}
