'use client';

import { useMemo, useState, useTransition, useEffect } from 'react';
import type { Budget, Expense } from '@/lib/types';
import { CATEGORIES } from '@/lib/categories';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { isThisMonth, parseISO } from 'date-fns';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { useForm } from 'react-hook-form';
import { saveBudgets, clearBudgets } from '@/firebase/firestore/mutations';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '../ui/scroll-area';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

export function BudgetsClient({
  expenses,
  budgets,
}: {
  expenses: Expense[];
  budgets: Budget[];
}) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSavePending, startSaveTransition] = useTransition();
  const [isClearPending, startClearTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();
  const userId = user?.uid;

  const budgetsMap = useMemo(
    () =>
      budgets.reduce((acc, budget) => {
        acc[budget.category] = budget.amount;
        return acc;
      }, {} as Record<string, number>),
    [budgets]
  );

  const form = useForm({
    defaultValues: CATEGORIES.reduce((acc, category) => {
      acc[`budget-${category.value}`] = budgetsMap[category.value] || '';
      return acc;
    }, {} as Record<string, string | number>),
  });

  useEffect(() => {
    // Reset form when budgets data changes
    const defaultValues = CATEGORIES.reduce((acc, category) => {
      acc[`budget-${category.value}`] = budgetsMap[category.value] || '';
      return acc;
    }, {} as Record<string, string | number>);
    form.reset(defaultValues);
  }, [budgets, form, budgetsMap]);

  const spendingThisMonth = useMemo(() => {
    return expenses
      .filter((e) => isThisMonth(parseISO(e.date)))
      .reduce((acc, expense) => {
        acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
        return acc;
      }, {} as Record<string, number>);
  }, [expenses]);

  const onSubmit = async (data: Record<string, any>) => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to save budgets.',
        variant: 'destructive',
      });
      return;
    }

    startSaveTransition(async () => {
      await saveBudgets(userId, data);
      toast({
        title: 'Budgets Saved',
        description: 'Your new budget settings have been applied.',
      });
      setIsDialogOpen(false);
    });
  };

  const handleClearBudgets = () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to clear budgets.',
        variant: 'destructive',
      });
      return;
    }
    startClearTransition(async () => {
      await clearBudgets(userId);
      toast({
        title: 'Budgets Cleared',
        description: 'All your budget amounts have been set to zero.',
      });
    });
  };

  return (
    <>
      <div className="flex justify-end gap-2">
        <Button
          onClick={handleClearBudgets}
          variant="destructive"
          disabled={isClearPending}
        >
          {isClearPending && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          Clear All Budgets
        </Button>
        <Button onClick={() => setIsDialogOpen(true)}>Set Budgets</Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => {
          const budgetAmount = budgetsMap[category.value] || 0;
          const spentAmount = spendingThisMonth[category.value] || 0;
          const progress =
            budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;
          const remaining = budgetAmount - spentAmount;

          return (
            <Card key={category.value}>
              <CardHeader>
                <CardTitle className="font-headline flex items-center justify-between text-xl">
                  <span>{category.label}</span>
                  <category.icon className="h-6 w-6 text-muted-foreground" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Progress value={Math.min(progress, 100)} />
                  <div className="text-sm text-muted-foreground">
                    <span
                      className={`font-medium ${
                        remaining < 0 ? 'text-destructive' : 'text-foreground'
                      }`}
                    >
                      ₹{spentAmount.toFixed(2)}
                    </span>
                    {' / '}
                    <span>₹{budgetAmount.toFixed(2)}</span>
                  </div>
                  <p
                    className={`text-xs ${
                      remaining < 0
                        ? 'text-destructive'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {remaining >= 0
                      ? `₹${remaining.toFixed(2)} remaining`
                      : `₹${Math.abs(remaining).toFixed(
                          2
                        )} over budget`}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-headline">Set Monthly Budgets</DialogTitle>
            <DialogDescription>
              Define your spending limits for each category. Any empty fields
              will be set to ₹0.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <ScrollArea className="h-96 pr-6">
              <div className="space-y-4 py-4">
                {CATEGORIES.map((category) => (
                  <div
                    key={category.value}
                    className="flex items-center justify-between gap-4"
                  >
                    <Label
                      htmlFor={`budget-${category.value}`}
                      className="whitespace-nowrap"
                    >
                      {category.label}
                    </Label>
                    <Input
                      id={`budget-${category.value}`}
                      type="number"
                      step="1"
                      placeholder="0"
                      className="w-32"
                      {...form.register(`budget-${category.value}`)}
                    />
                  </div>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSavePending}>
                {isSavePending ? 'Saving...' : 'Save Budgets'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
