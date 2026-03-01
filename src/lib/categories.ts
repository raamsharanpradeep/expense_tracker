import {
  Utensils,
  Car,
  ShoppingCart,
  Home,
  Lightbulb,
  HeartPulse,
  Ticket,
  ShoppingBasket,
  MoreHorizontal,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORIES = [
  { value: 'food', label: 'Food & Dining', icon: Utensils },
  { value: 'transport', label: 'Transport', icon: Car },
  { value: 'shopping', label: 'Shopping', icon: ShoppingCart },
  { value: 'housing', label: 'Housing', icon: Home },
  { value: 'utilities', label: 'Utilities', icon: Lightbulb },
  { value: 'health', label: 'Health', icon: HeartPulse },
  { value: 'entertainment', label: 'Entertainment', icon: Ticket },
  { value: 'groceries', label: 'Groceries', icon: ShoppingBasket },
  { value: 'other', label: 'Other', icon: MoreHorizontal },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]['value'];

export const CATEGORY_MAP = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.value] = category;
    return acc;
  },
  {} as Record<
    CategoryValue,
    { label: string; icon: LucideIcon }
  >
);
