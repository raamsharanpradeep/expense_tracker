'use server';
/**
 * @fileOverview This file defines a Genkit flow for scanning a receipt image and extracting expense details.
 *
 * - scanReceipt - A function that parses a receipt image to create an expense.
 * - ScanReceiptInput - The input type for the scanReceipt function.
 * - ScanReceiptOutput - The return type for the scanReceipt function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CATEGORIES } from '@/lib/categories';

const ScanReceiptInputSchema = z.object({
  receiptDataUri: z
    .string()
    .describe(
      "A photo of a receipt, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});

export type ScanReceiptInput = z.infer<typeof ScanReceiptInputSchema>;

const ScanReceiptOutputSchema = z.object({
  amount: z.number().describe('The total amount of the expense.'),
  description: z
    .string()
    .describe(
      'A short description of the vendor or main items on the receipt.'
    ),
  category: z
    .enum(CATEGORIES.map((c) => c.value) as [string, ...string[]])
    .describe('The most likely category for the expense.'),
  date: z
    .string()
    .transform((str) => new Date(str).toISOString())
    .describe('The date of the transaction in ISO 8601 format.'),
});

export type ScanReceiptOutput = z.infer<typeof ScanReceiptOutputSchema>;

export async function scanReceipt(
  input: ScanReceiptInput
): Promise<ScanReceiptOutput> {
  return scanReceiptFlow(input);
}

const prompt = ai.definePrompt({
  name: 'scanReceiptPrompt',
  input: { schema: ScanReceiptInputSchema },
  output: { schema: ScanReceiptOutputSchema },
  prompt: `You are an expert at parsing receipt images to extract structured financial expense data.

The available categories are:
- food
- transport
- shopping
- housing
- utilities
- health
- entertainment
- groceries
- other

Analyze the following receipt image. Extract the total amount, the date of the transaction, and determine a concise description (like the merchant's name). Finally, classify it into the most appropriate category. If no date is visible, use the current date.

Receipt: {{media url=receiptDataUri}}
`,
});

const scanReceiptFlow = ai.defineFlow(
  {
    name: 'scanReceiptFlow',
    inputSchema: ScanReceiptInputSchema,
    outputSchema: ScanReceiptOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
