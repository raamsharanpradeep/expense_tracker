import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { CATEGORY_MAP } from '@/lib/categories';
import type { Expense } from '@/lib/types';
import { format } from 'date-fns';

export function RecentTransactions({
  transactions,
}: {
  transactions: Expense[];
}) {
  if (transactions.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No transactions yet.
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {transactions.map((transaction) => {
        const category = CATEGORY_MAP[transaction.category];
        const Icon = category?.icon;
        return (
          <div key={transaction.id} className="flex items-center gap-4">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-primary text-primary-foreground">
                {Icon && <Icon className="h-5 w-5" />}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 gap-1">
              <p className="text-sm font-medium leading-none">
                {transaction.description}
              </p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(transaction.date), 'MMMM d, yyyy')}
              </p>
            </div>
            <div className="ml-auto font-medium">
              -₹{transaction.amount.toFixed(2)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
