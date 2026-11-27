import { setupIonicReact } from '@ionic/react';
import { createRoot } from 'react-dom/client';
import App from '@/App';
import { initializeDatabase } from '@/database/connection';
import { useRateStore } from '@/store/rateStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTransactionStore } from '@/store/transactionStore';
import { useTransferStore } from '@/store/transferStore';
import { useWalletStore } from '@/store/walletStore';
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@fontsource/geist-sans/latin-400.css';
import '@fontsource/geist-sans/latin-500.css';
import '@fontsource/geist-sans/latin-600.css';
import '@fontsource/geist-sans/latin-700.css';
import '@fontsource/geist-mono/latin-400.css';
import '@fontsource/geist-mono/latin-500.css';
import '@fontsource/geist-mono/latin-600.css';
import '@/theme/index.css';

setupIonicReact({ mode: 'md' });

const container = document.getElementById('root');
if (!container) throw new Error('No se encontró el elemento root');

async function bootstrap(): Promise<void> {
  await initializeDatabase();
  await Promise.all([
    useSettingsStore.getState().load(),
    useRateStore.getState().load(),
    useWalletStore.getState().load(),
    useTransactionStore.getState().load(),
    useTransferStore.getState().load(),
  ]);
  createRoot(container!).render(<App />);
}

void bootstrap().catch((error: unknown) => {
  container.textContent = `No se pudo iniciar la aplicación: ${error instanceof Error ? error.message : String(error)}`;
});
