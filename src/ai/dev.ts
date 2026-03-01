'use server';
import { config } from 'dotenv';
config();

import { shutdown } from 'genkit';
import '@/ai/flows/categorize-transaction.ts';
import '@/ai/flows/savings-tips.ts';
import '@/ai/flows/create-expense-from-text.ts';
import '@/ai/flows/scan-receipt.ts';

process.on('SIGTERM', async () => {
  await shutdown();
  process.exit(0);
});
