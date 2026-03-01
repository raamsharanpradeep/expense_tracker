'use client';

import {
  useCollection,
  useUser,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { DashboardClient } from '@/components/app/dashboard-client';
import type { Budget, Expense } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefresh } from '@/hooks/use-refresh';

export default function DashboardPage() {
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
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-28" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Skeleton className="h-80 lg:col-span-4" />
          <Skeleton className="h-80 lg:col-span-3" />
        </div>
      </div>
    );
  }

  return <DashboardClient expenses={expenses || []} budgets={budgets || []} />;
}
