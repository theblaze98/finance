import { z } from 'zod';
import Big from 'big.js';
import { amountToMinor } from '@/utils/money';

export const currencySchema = z.enum(['VES', 'USD']);
export const themeSchema = z.enum(['light', 'dark', 'system']);
export const categoryKindSchema = z.enum(['income', 'expense']);

const decimalPattern = /^\d{1,12}(\.\d{1,2})?$/;

export const amountInputSchema = z
  .string()
  .trim()
  .regex(decimalPattern, 'Usa hasta 2 decimales (ej. 1250.50)')
  .refine((value) => amountToMinor(value) > 0, 'El monto debe ser mayor a cero');

export const nonnegativeAmountSchema = z
  .string()
  .trim()
  .regex(decimalPattern, 'Usa hasta 2 decimales (ej. 1250.50)');

export const walletInputSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(60, 'Máximo 60 caracteres'),
  currency: currencySchema,
  initialBalance: nonnegativeAmountSchema,
});

export type WalletInput = z.infer<typeof walletInputSchema>;

export const transactionInputSchema = z.object({
  type: z.enum(['income', 'expense', 'adjustment']),
  walletId: z.string().min(1, 'Selecciona una cartera'),
  amount: amountInputSchema,
  direction: z.enum(['increase', 'decrease']).default('increase'),
  description: z.string().trim().min(1, 'Escribe una descripción').max(140, 'Máximo 140 caracteres'),
  categoryId: z.string().nullable(),
  occurredAt: z.string().min(1, 'Selecciona una fecha'),
  notes: z.string().trim().max(500, 'Máximo 500 caracteres').nullable(),
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;

export const transferInputSchema = z
  .object({
    fromWalletId: z.string().min(1, 'Selecciona la cartera de origen'),
    toWalletId: z.string().min(1, 'Selecciona la cartera de destino'),
    amount: amountInputSchema,
    occurredAt: z.string().min(1, 'Selecciona una fecha'),
    description: z.string().trim().max(140).nullable(),
  })
  .refine((value) => value.fromWalletId !== value.toWalletId, {
    message: 'Las carteras de origen y destino deben ser distintas',
    path: ['toWalletId'],
  });

export type TransferInput = z.infer<typeof transferInputSchema>;

export const rateInputSchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,6})?$/, 'Formato inválido (ej. 450.50)')
  .refine((value) => new Big(value).gt(0), 'La tasa debe ser mayor a cero');

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Escribe un nombre').max(40, 'Máximo 40 caracteres'),
  kind: categoryKindSchema,
  icon: z.string().trim().max(60).nullable(),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido').nullable(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const settingsInputSchema = z.object({
  displayCurrency: currencySchema,
  defaultWalletCurrency: currencySchema,
  theme: themeSchema,
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

/* ---------- Validación de importación: filas tal como se guardan en SQLite ---------- */

const walletRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  currency: currencySchema,
  initial_balance_minor: z.number().int(),
  created_at: z.string(),
  status: z.enum(['active', 'archived']),
  sort_order: z.number().int(),
});

const categoryRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  kind: categoryKindSchema,
  icon: z.string().nullable(),
  color: z.string().nullable(),
  is_system: z.union([z.literal(0), z.literal(1)]),
  created_at: z.string(),
});

const exchangeRateRowSchema = z.object({
  id: z.string().uuid(),
  usd_to_ves: z.string().regex(/^\d+(\.\d{1,10})?$/),
  effective_at: z.string(),
  note: z.string().nullable(),
});

const settingsRowSchema = z.object({
  id: z.literal('app'),
  display_currency: currencySchema,
  default_wallet_currency: currencySchema,
  theme: themeSchema,
  updated_at: z.string(),
});

const transactionRowSchema = z.object({
  id: z.string().uuid(),
  wallet_id: z.string().uuid(),
  type: z.enum(['income', 'expense', 'adjustment', 'transfer_out', 'transfer_in']),
  amount_minor: z.number().int().refine((value) => value !== 0),
  currency: currencySchema,
  description: z.string(),
  category_id: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  occurred_at: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  transfer_id: z.string().uuid().nullable(),
});

const transferRowSchema = z.object({
  id: z.string().uuid(),
  from_tx_id: z.string().uuid(),
  to_tx_id: z.string().uuid(),
  from_wallet_id: z.string().uuid(),
  to_wallet_id: z.string().uuid(),
  from_amount_minor: z.number().int().positive(),
  to_amount_minor: z.number().int().positive(),
  from_currency: currencySchema,
  to_currency: currencySchema,
  rate: z.string().regex(/^\d+(\.\d{1,10})?$/),
  usd_ves_rate: z.string().regex(/^\d+(\.\d{1,10})?$/),
  created_at: z.string(),
});

export const backupSchema = z
  .object({
    version: z.literal(1),
    exportedAt: z.string(),
    wallets: z.array(walletRowSchema),
    categories: z.array(categoryRowSchema),
    exchangeRates: z.array(exchangeRateRowSchema).min(1),
    settings: settingsRowSchema,
    transactions: z.array(transactionRowSchema),
    transfers: z.array(transferRowSchema),
  })
  .superRefine((data, context) => {
    const walletIds = new Set(data.wallets.map((wallet) => wallet.id));
    const transactionIds = new Set(data.transactions.map((transaction) => transaction.id));
    const categoryIds = new Set(data.categories.map((category) => category.id));

    data.transactions.forEach((transaction, index) => {
      if (!walletIds.has(transaction.wallet_id)) {
        context.addIssue({ code: 'custom', path: ['transactions', index, 'wallet_id'], message: 'Cartera inexistente' });
      }
      if (transaction.category_id !== null && !categoryIds.has(transaction.category_id)) {
        context.addIssue({ code: 'custom', path: ['transactions', index, 'category_id'], message: 'Categoría inexistente' });
      }
      if (transaction.type.startsWith('transfer') && transaction.transfer_id === null) {
        context.addIssue({ code: 'custom', path: ['transactions', index, 'transfer_id'], message: 'Transferencia sin vínculo' });
      }
    });

    data.transfers.forEach((transfer, index) => {
      if (!transactionIds.has(transfer.from_tx_id) || !transactionIds.has(transfer.to_tx_id)) {
        context.addIssue({ code: 'custom', path: ['transfers', index], message: 'Movimientos de transferencia inexistentes' });
      }
      if (transfer.from_wallet_id === transfer.to_wallet_id) {
        context.addIssue({ code: 'custom', path: ['transfers', index], message: 'Transferencia inválida' });
      }
    });
  });

export type BackupInput = z.infer<typeof backupSchema>;
