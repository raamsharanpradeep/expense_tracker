'use client';

import {
  useCollection,
  useUser,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { AiCategorizerClient } from '@/components/app/ai-categorizer-client';
import type { ExampleTransaction } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRefresh } from '@/hooks/use-refresh';

function AiCategorizerPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { refreshKey } = useRefresh();
  const userId = user?.uid;

  const examplesQuery = useMemoFirebase(
    () =>
      firestore && userId
        ? collection(firestore, 'users', userId, 'examples')
        : null,
    [firestore, userId, refreshKey]
  );
  const { data: examples, isLoading: examplesLoading } =
    useCollection<ExampleTransaction>(examplesQuery);

  const isLoading = isUserLoading || (!!user && examplesLoading);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-headline text-3xl font-bold tracking-tight">
            AI Categorizer
          </h1>
          <p className="text-muted-foreground">
            Train the AI to automatically categorize your transactions.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          AI Categorizer
        </h1>
        <p className="text-muted-foreground">
          Train the AI to automatically categorize your transactions.
        </p>
      </div>
      <AiCategorizerClient initialExamples={examples || []} />
    </div>
  );
}
export default AiCategorizerPage;
