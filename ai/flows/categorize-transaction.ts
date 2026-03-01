'use server';

/**
 * @fileOverview This file defines a Genkit flow for categorizing transactions based on user descriptions and past categorizations.
 *
 * The flow uses a prompt to instruct the LLM to categorize a transaction description, taking into account example transactions provided by the user.
 *
 * - categorizeTransaction - A function that categorizes a transaction.
 * - CategorizeTransactionInput - The input type for the categorizeTransaction function.
 * - CategorizeTransactionOutput - The return type for the categorizeTransaction function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CategorizeTransactionInputSchema = z.object({
  description: z.string().describe('The description of the transaction to categorize.'),
  exampleTransactions: z.array(
    z.object({
      description: z.string().describe('Example transaction description.'),
      category: z.string().describe('The category of the example transaction.'),
    })
  ).describe('Example transactions with descriptions and categories to train the AI.'),
});

export type CategorizeTransactionInput = z.infer<typeof CategorizeTransactionInputSchema>;

const CategorizeTransactionOutputSchema = z.object({
  category: z.string().describe('The predicted category for the transaction.'),
});

export type CategorizeTransactionOutput = z.infer<typeof CategorizeTransactionOutputSchema>;

export async function categorizeTransaction(input: CategorizeTransactionInput): Promise<CategorizeTransactionOutput> {
  return categorizeTransactionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeTransactionPrompt',
  input: {schema: CategorizeTransactionInputSchema},
  output: {schema: CategorizeTransactionOutputSchema},
  prompt: `You are an expert at categorizing financial transactions.

  Based on the provided examples, categorize the following transaction description into one of the existing categories.  If none of the existing categories fit, choose the 'Other' category.

  Transaction Description: {{{description}}}

  Example Transactions:
  {{#each exampleTransactions}}
  - Description: {{{this.description}}}, Category: {{{this.category}}}
  {{/each}}

  Return ONLY the category.
  `,
});

const categorizeTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeTransactionFlow',
    inputSchema: CategorizeTransactionInputSchema,
    outputSchema: CategorizeTransactionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
