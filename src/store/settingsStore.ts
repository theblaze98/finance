import { create } from 'zustand';
import {
  createCategory,
  editCategory,
  listCategories,
  removeCategory,
} from '@/services/categoryService';
import { getAppSettings, saveSettings } from '@/services/settingsService';
import type { CategoryInput, SettingsInput } from '@/schemas/finance';
import type { AppSettings, Category } from '@/types/finance';
import { useUiStore } from '@/store/uiStore';

interface SettingsState {
  settings: AppSettings | null;
  categories: Category[];
  load(): Promise<void>;
  update(input: SettingsInput): Promise<void>;
  addCategory(input: CategoryInput): Promise<void>;
  editCategory(id: string, input: CategoryInput): Promise<void>;
  removeCategory(id: string): Promise<void>;
}

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  settings: null,
  categories: [],
  async load() {
    const [settings, categories] = await Promise.all([getAppSettings(), listCategories()]);
    useUiStore.getState().setTheme(settings.theme);
    set({ settings, categories });
  },
  async update(input) {
    const settings = await saveSettings(input);
    useUiStore.getState().setTheme(settings.theme);
    set({ settings });
  },
  async addCategory(input) {
    await createCategory(input);
    await get().load();
  },
  async editCategory(id, input) {
    await editCategory(id, input);
    await get().load();
  },
  async removeCategory(id) {
    await removeCategory(id);
    await get().load();
  },
}));
