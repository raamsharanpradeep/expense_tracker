'use server';
/**
 * @fileOverview This file defines a Genkit flow for creating an expense from a natural language string.
 *
 * - createExpenseFromText - A function that parses a string to create an expense.
 * - CreateExpenseFromTextInput - The input type for the createExpenseFromText function.
 * - CreateExpenseFromTextOutput - The return type for the createExpenseFromText function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { CATEGORIES } from '@/lib/categories';

const CreateExpenseFromTextInputSchema = z.object({
  text: z.string().describe('The natural language text describing the expense.'),
});

export type CreateExpenseFromTextInput = z.infer<
  typeof CreateExpenseFromTextInputSchema
>;

const CreateExpenseFromTextOutputSchema = z.object({
  amount: z.number().describe('The numerical amount of the expense.'),
  description: z.string().describe('A short description of the expense.'),
  category: z
    .enum(CATEGORIES.map((c) => c.value) as [string, ...string[]])
    .describe('The most likely category for the expense.'),
});

export type CreateExpenseFromTextOutput = z.infer<
  typeof CreateExpenseFromTextOutputSchema
>;

export async function createExpenseFromText(
  input: CreateExpenseFromTextInput
): Promise<CreateExpenseFromTextOutput> {
  return createExpenseFromTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'createExpenseFromTextPrompt',
  input: { schema: CreateExpenseFromTextInputSchema },
  output: { schema: CreateExpenseFromTextOutputSchema },
  prompt: `You are an expert at parsing natural language descriptions of financial expenses.
Your task is to extract the expense amount, a concise description, and the most appropriate category from the user's text.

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

Analyze the following text and return the structured expense data. The description should be a clean, short summary of the item purchased.

User's Text:
"{{{text}}}"
`,
});

const createExpenseFromTextFlow = ai.defineFlow(
  {
    name: 'createExpenseFromTextFlow',
    inputSchema: CreateExpenseFromTextInputSchema,
    outputSchema: CreateExpenseFromTextOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
