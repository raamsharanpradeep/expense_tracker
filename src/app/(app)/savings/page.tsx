'use client';

import {
  useCollection,
  useUser,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { SavingsClient } from '@/components/app/savings-client';
import type { Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefresh } from '@/hooks/use-refresh';

function SavingsPage() {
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

  const isLoading = isUserLoading || (!!user && expensesLoading);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            Savings Tips
          </h1>
          <p className="text-muted-foreground">
            Let AI analyze your spending and find ways to save money.
          </p>
        </div>
        <div className="space-y-6">
          <Skeleton className="h-40" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Savings Tips
        </h1>
        <p className="text-muted-foreground">
          Let AI analyze your spending and find ways to save money.
        </p>
      </div>
      <SavingsClient expenses={expenses || []} />
    </div>
  );
}

export default SavingsPage;
