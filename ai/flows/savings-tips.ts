'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating savings tips based on a user's expenses.
 *
 * - generateSavingsTips - A function that analyzes expenses and returns savings tips.
 * - GenerateSavingsTipsInput - The input type for the generateSavingsTips function.
 * - GenerateSavingsTipsOutput - The return type for the generateSavingsTips function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateSavingsTipsInputSchema = z.object({
  expenses: z.array(
    z.object({
      category: z.string(),
      amount: z.number(),
      description: z.string(),
    })
  ),
});
export type GenerateSavingsTipsInput = z.infer<
  typeof GenerateSavingsTipsInputSchema
>;

const TipSchema = z.object({
  category: z.string().describe('The category this tip applies to (e.g., "food", "shopping").'),
  title: z.string().describe('A short, catchy title for the savings tip.'),
  description: z.string().describe('A detailed, actionable description of how to save money.'),
});

const GenerateSavingsTipsOutputSchema = z.object({
  tips: z.array(TipSchema).describe('An array of personalized savings tips.'),
});

export type GenerateSavingsTipsOutput = z.infer<
  typeof GenerateSavingsTipsOutputSchema
>;

export async function generateSavingsTips(
  input: GenerateSavingsTipsInput
): Promise<GenerateSavingsTipsOutput> {
  return savingsTipsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'savingsTipsPrompt',
  input: { schema: GenerateSavingsTipsInputSchema },
  output: { schema: GenerateSavingsTipsOutputSchema },
  prompt: `You are a friendly and encouraging financial advisor. Your goal is to help users save money by analyzing their total spending habits.

Based on the following list of expenses, analyze the total expense breakdown and generate 3-5 creative and actionable tips for reducing spending. For each tip, provide a relevant category, a short title, and a clear description. Focus on the categories with the highest spending, but provide a variety of suggestions.

Make the tips practical and encouraging.

Expenses:
{{#each expenses}}
- Category: {{{this.category}}}, Amount: ₹{{{this.amount}}}, Description: {{{this.description}}}
{{/each}}
`,
});

const savingsTipsFlow = ai.defineFlow(
  {
    name: 'savingsTipsFlow',
    inputSchema: GenerateSavingsTipsInputSchema,
    outputSchema: GenerateSavingsTipsOutputSchema,
  },
  async (input) => {
    if (input.expenses.length === 0) {
      return { tips: [] };
    }
    const { output } = await prompt(input);
    return output!;
  }
);
