'use client';

import type { Expense, Budget } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PlusCircle,
  DollarSign,
  Target,
  Receipt,
  Mic,
  Loader2,
  ScanLine,
} from 'lucide-react';
import { useState, useMemo, useTransition, useRef, useEffect } from 'react';
import { CategoryPieChart } from '@/components/app/category-pie-chart';
import { RecentTransactions } from '@/components/app/recent-transactions';
import { ExpenseDialog } from '@/components/app/expense-dialog';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { createExpenseFromText } from '@/ai/flows/create-expense-from-text';
import { scanReceipt } from '@/ai/flows/scan-receipt';
import { addExpense } from '@/firebase/firestore/mutations';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function DashboardClient({
  expenses,
  budgets,
}: {
  expenses: Expense[];
  budgets: Budget[];
}) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isCreatingExpense, startCreateExpenseTransition] = useTransition();
  const [isScanning, startScanningTransition] = useTransition();
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useUser();
  const userId = user?.uid;


  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.interimResults = false;
      recognitionRef.current.maxAlternatives = 1;

      recognitionRef.current.onresult = (event: any) => {
        const speechResult = event.results[0][0].transcript;
        handleAiExpenseCreation(speechResult);
      };

      recognitionRef.current.onspeechend = () => {
        setIsListening(false);
        recognitionRef.current.stop();
      };

      recognitionRef.current.onerror = (event: any) => {
        setIsListening(false);
        toast({
          title: 'Voice Recognition Error',
          description: `An error occurred: ${event.error}. Please try again.`,
          variant: 'destructive',
        });
      };
    }
  }, [toast]);

  const handleListen = () => {
    if (!recognitionRef.current) {
      toast({
        title: 'Voice Recognition Not Supported',
        description: 'Your browser does not support speech recognition.',
        variant: 'destructive',
      });
      return;
    }
    if (isListening || isCreatingExpense) {
      return;
    }
    setIsListening(true);
    recognitionRef.current.start();
  };

  const handleAiExpenseCreation = (text: string) => {
    startCreateExpenseTransition(async () => {
      try {
        if (!userId) throw new Error("User not authenticated.");
        const result = await createExpenseFromText({ text });
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('description', result.description);
        formData.append('amount', result.amount.toString());
        formData.append('category', result.category);
        formData.append('date', new Date().toISOString());
        await addExpense(formData);
        toast({
          title: 'Expense Added!',
          description: `Added "${result.description}" for ₹${result.amount}.`,
        });
      } catch (e) {
        console.error(e);
        toast({
          title: 'AI Error',
          description: 'Could not understand the expense. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsListening(false);
      }
    });
  };

  const handleScanReceiptClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const dataUri = reader.result as string;
      startScanningTransition(async () => {
        try {
           if (!userId) throw new Error("User not authenticated.");
          const result = await scanReceipt({ receiptDataUri: dataUri });
          const formData = new FormData();
          formData.append('userId', userId);
          formData.append('description', result.description);
          formData.append('amount', result.amount.toString());
          formData.append('category', result.category);
          formData.append('date', result.date);
          await addExpense(formData);
          toast({
            title: 'Expense Added from Receipt!',
            description: `Added "${result.description}" for ₹${result.amount}.`,
          });
        } catch (e) {
          console.error(e);
          toast({
            title: 'AI Error',
            description: 'Could not read the receipt. Please try again.',
            variant: 'destructive',
          });
        }
      });
    };
    reader.onerror = (error) => {
      console.error(error);
      toast({
        title: 'File Error',
        description: 'Could not read the selected file.',
        variant: 'destructive',
      });
    };
  };

  const { totalSpendingThisMonth, totalBudgetThisMonth } = useMemo(() => {
    const now = new Date();
    const monthInterval = {
      start: startOfMonth(now),
      end: endOfMonth(now),
    };
    const expensesThisMonth = expenses.filter((e) =>
      isWithinInterval(new Date(e.date), monthInterval)
    );
    const totalSpendingThisMonth = expensesThisMonth.reduce(
      (sum, e) => sum + e.amount,
      0
    );
    const totalBudgetThisMonth = budgets.reduce((sum, b) => sum + b.amount, 0);

    return { totalSpendingThisMonth, totalBudgetThisMonth };
  }, [expenses, budgets]);

  const budgetRemaining = totalBudgetThisMonth - totalSpendingThisMonth;
  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [expenses]);

  const isAiProcessing = isListening || isCreatingExpense;
  const isBusy = isAiProcessing || isScanning;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="font-headline text-3xl font-bold tracking-tight">
          Dashboard
        </h1>
        <div className="flex items-center gap-2">
          <Button onClick={() => setIsDialogOpen(true)} variant="outline">
            <PlusCircle />
            Add Manually
          </Button>
          <Button onClick={handleListen} disabled={isBusy}>
            {isAiProcessing ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Mic />
            )}
            {isListening
              ? 'Listening...'
              : isCreatingExpense
                ? 'Saving...'
                : 'Add by Voice'}
          </Button>
          <Button onClick={handleScanReceiptClick} disabled={isBusy}>
            {isScanning ? (
              <Loader2 className="animate-spin" />
            ) : (
              <ScanLine />
            )}
            Scan Receipt
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/png, image/jpeg, image/webp"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Spending This Month
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-headline text-2xl font-bold">
              ₹{totalSpendingThisMonth.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {format(new Date(), 'MMMM yyyy')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Monthly Budget Remaining
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className={`font-headline text-2xl font-bold ${
                budgetRemaining < 0 ? 'text-destructive' : ''
              }`}
            >
              ₹{budgetRemaining.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              of ₹{totalBudgetThisMonth.toFixed(2)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Transactions
            </CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-headline text-2xl font-bold">
              +{expenses.length}
            </div>
            <p className="text-xs text-muted-foreground">
              All-time transactions
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="font-headline">
              Spending by Category
            </CardTitle>
            <CardDescription>
              Your spending breakdown for this month.
            </CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <CategoryPieChart expenses={expenses} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-headline">Recent Transactions</CardTitle>
            <CardDescription>
              Your 5 most recent transactions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentTransactions transactions={recentExpenses} />
          </CardContent>
        </Card>
      </div>
      <ExpenseDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </div>
  );
}
