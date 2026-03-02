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

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { CATEGORIES } from '@/lib/categories';

const CategorizeTransactionInputSchema = z.object({
  description: z
    .string()
    .describe('The description of the transaction to categorize.'),
  exampleTransactions: z
    .array(
      z.object({
        description: z.string().describe('Example transaction description.'),
        category: z
          .string()
          .describe('The category of the example transaction.'),
      })
    )
    .describe(
      'Example transactions with descriptions and categories to train the AI.'
    ),
});

export type CategorizeTransactionInput = z.infer<
  typeof CategorizeTransactionInputSchema
>;

const CategorizeTransactionOutputSchema = z.object({
  category: z
    .enum(CATEGORIES.map((c) => c.value) as [string, ...string[]])
    .describe('The predicted category for the transaction.'),
});

export type CategorizeTransactionOutput = z.infer<
  typeof CategorizeTransactionOutputSchema
>;

export async function categorizeTransaction(
  input: CategorizeTransactionInput
): Promise<CategorizeTransactionOutput> {
  return categorizeTransactionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeTransactionPrompt',
  input: {
    schema: CategorizeTransactionInputSchema.extend({
      availableCategories: z.array(z.string()),
    }),
  },
  output: { schema: CategorizeTransactionOutputSchema },
  prompt: `You are an expert at categorizing financial transactions.

Based on the provided examples and the list of available categories, categorize the following transaction description.

Transaction Description: "{{{description}}}"

Available Categories:
{{#each availableCategories}}
- {{{this}}}
{{/each}}

Example Transactions:
{{#each exampleTransactions}}
- Description: "{{{this.description}}}", Category: "{{{this.category}}}"
{{/each}}

Identify the most appropriate category from the list above. If none of the categories fit perfectly, choose 'other'.`,
});

const categorizeTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeTransactionFlow',
    inputSchema: CategorizeTransactionInputSchema,
    outputSchema: CategorizeTransactionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt({
      ...input,
      availableCategories: CATEGORIES.map((c) => c.value),
    });
    return output!;
  }
);
