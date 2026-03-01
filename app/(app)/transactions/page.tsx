'use client';

import {
  useCollection,
  useUser,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { TransactionsClient } from '@/components/app/transactions-client';
import type { Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefresh } from '@/hooks/use-refresh';

function TransactionsPage() {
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
            Transactions
          </h1>
          <p className="text-muted-foreground">
            View and manage all your expenses.
          </p>
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Transactions
        </h1>
        <p className="text-muted-foreground">
          View and manage all your expenses.
        </p>
      </div>
      <TransactionsClient expenses={expenses || []} />
    </div>
  );
}

export default TransactionsPage;
