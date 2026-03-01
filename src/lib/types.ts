import type { CategoryValue } from './categories';
import type { User as FirebaseUser } from 'firebase/auth';

export type Expense = {
  id: string;
  amount: number;
  date: string; // ISO 8601 format
  description: string;
  category: CategoryValue;
};

export type Budget = {
  category: CategoryValue;
  amount: number;
};

export type ExampleTransaction = {
  id: string;
  description: string;
  category: CategoryValue;
};

export type AppUser = FirebaseUser;
