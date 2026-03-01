'use client';

import {
  useCollection,
  useUser,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { BudgetsClient } from '@/components/app/budgets-client';
import type { Budget, Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefresh } from '@/hooks/use-refresh';

function BudgetsPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { refreshKey } = useRefresh();
  const userId = user?.uid;

  const expensesQuery = useMemoFirebase(
    () =>
      firestore && userId
        ? collection(firestore, 'users', userId, 'expenses')
        : null,
    [firestore, userId, refreshKey]
  );
  const { data: expenses, isLoading: expensesLoading } =
    useCollection<Expense>(expensesQuery);

  const budgetsQuery = useMemoFirebase(
    () =>
      firestore && userId
        ? collection(firestore, 'users', userId, 'budgets')
        : null,
    [firestore, userId, refreshKey]
  );
  const { data: budgets, isLoading: budgetsLoading } =
    useCollection<Budget>(budgetsQuery);

  const isLoading =
    isUserLoading || (!!user && (expensesLoading || budgetsLoading));

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            Budgets
          </h1>
          <p className="text-muted-foreground">
            Set and track your monthly spending goals for each category.
          </p>
        </div>
        <div className="space-y-6">
          <div className="flex justify-end">
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(9)].map((_, i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Budgets
        </h1>
        <p className="text-muted-foreground">
          Set and track your monthly spending goals for each category.
        </p>
      </div>
      <BudgetsClient expenses={expenses || []} budgets={budgets || []} />
    </div>
  );
}

export default BudgetsPage;
