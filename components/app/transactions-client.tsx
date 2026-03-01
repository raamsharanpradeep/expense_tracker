'use client';

import { useState, useMemo, useTransition } from 'react';
import type { Expense } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import {
  Calendar as CalendarIcon,
  ArrowUpDown,
  Loader2,
  Trash2,
} from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import {
  DateRange,
  SelectRangeEventHandler,
} from 'react-day-picker';
import { format, isWithinInterval } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { CATEGORY_MAP } from '@/lib/categories';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { clearTransactions } from '@/firebase/firestore/mutations';

type SortKey = keyof Expense | 'none';

export function TransactionsClient({ expenses }: { expenses: Expense[] }) {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined,
  });
  const [sortConfig, setSortConfig] = useState<{
    key: SortKey;
    direction: 'asc' | 'desc';
  }>({ key: 'date', direction: 'desc' });
  const [isDeleting, startDeleteTransition] = useTransition();
  const { user } = useUser();
  const { toast } = useToast();
  const userId = user?.uid;

  const handleDateRangeSelect: SelectRangeEventHandler = (range) => {
    setDateRange(range);
  };

  const handleClearTransactions = async () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to clear transactions.',
        variant: 'destructive',
      });
      return;
    }
    startDeleteTransition(async () => {
      await clearTransactions(userId);
      toast({
        title: 'Transactions Cleared',
        description: 'Your entire transaction history has been deleted.',
      });
    });
  };

  const filteredExpenses = useMemo(() => {
    let filtered = expenses;
    if (dateRange?.from && dateRange?.to) {
      const interval = { start: dateRange.from, end: dateRange.to };
      filtered = expenses.filter((e) =>
        isWithinInterval(new Date(e.date), interval)
      );
    }
    return filtered;
  }, [expenses, dateRange]);

  const sortedExpenses = useMemo(() => {
    if (sortConfig.key === 'none') {
      return filteredExpenses;
    }
    return [...filteredExpenses].sort((a, b) => {
      const aVal = a[sortConfig.key as keyof Expense];
      const bVal = b[sortConfig.key as keyof Expense];

      let comparison = 0;
      if (aVal > bVal) {
        comparison = 1;
      } else if (aVal < bVal) {
        comparison = -1;
      }

      return sortConfig.direction === 'desc' ? -comparison : comparison;
    });
  }, [filteredExpenses, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex items-center justify-between">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Clear All Transactions
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete
                  your entire transaction history.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleClearTransactions}
                  disabled={isDeleting}
                  className="bg-destructive hover:bg-destructive/90"
                >
                  {isDeleting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Yes, delete all transactions
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={'outline'}
                className="w-auto justify-start text-left font-normal"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                  dateRange.to ? (
                    <>
                      {format(dateRange.from, 'LLL dd, y')} -{' '}
                      {format(dateRange.to, 'LLL dd, y')}
                    </>
                  ) : (
                    format(dateRange.from, 'LLL dd, y')
                  )
                ) : (
                  <span>Pick a date range</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange}
                onSelect={handleDateRangeSelect}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={() => requestSort('category')}
                  >
                    Category
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => requestSort('date')}>
                    Date
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="text-right">
                  <Button variant="ghost" onClick={() => requestSort('amount')}>
                    Amount
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedExpenses.length > 0 ? (
                sortedExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="font-medium">
                      {expense.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {CATEGORY_MAP[expense.category]?.label || 'Other'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(expense.date), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      ₹{expense.amount.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
