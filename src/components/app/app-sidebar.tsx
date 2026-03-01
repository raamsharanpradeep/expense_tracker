'use client';

import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ArrowRightLeft,
  Target,
  Sparkles,
  Lightbulb,
  Trash2,
  Loader2,
  RefreshCcw,
  Wallet,
} from 'lucide-react';
import {
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { useTransition } from 'react';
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
import { resetAllData } from '@/firebase/firestore/mutations';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { useUser } from '@/firebase';
import { useRefresh } from '@/hooks/use-refresh';

const navItems = [
  {
    href: '/dashboard',
    icon: LayoutDashboard,
    label: 'Dashboard',
  },
  {
    href: '/transactions',
    icon: ArrowRightLeft,
    label: 'Transactions',
  },
  {
    href: '/budgets',
    icon: Target,
    label: 'Budgets',
  },
  {
    href: '/categorizer',
    icon: Sparkles,
    label: 'AI Categorizer',
  },
  {
    href: '/savings',
    icon: Lightbulb,
    label: 'Savings Tips',
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [isResetting, startResetTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();
  const userId = user?.uid;
  const { forceRefresh } = useRefresh();

  const handleRefresh = () => {
    handleReset();
  };

  const handleReset = async () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to reset data.',
        variant: 'destructive',
      });
      return;
    }
    startResetTransition(async () => {
      await resetAllData(userId);
      forceRefresh(); // Force a refresh after reset
      toast({
        title: 'Data Reset',
        description: 'All your application data has been successfully cleared.',
      });
    });
  };

  return (
    <>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wallet className="h-6 w-6" />
          </div>
          <h1 className="font-headline text-2xl font-bold">Expense Tracker</h1>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-4">
        <SidebarMenu>
          {navItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
                tooltip={item.label}
              >
                <Link href={item.href}>
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 space-y-2">
        <Button variant="outline" className="w-full" onClick={handleRefresh}>
          <RefreshCcw className="mr-2 h-4 w-4" />
          Refresh All Data
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-full">
              <Trash2 className="mr-2 h-4 w-4" />
              Reset All Data
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete all
                your expenses, budgets, and AI training data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isResetting}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleReset}
                disabled={isResetting}
                className="bg-destructive hover:bg-destructive/90"
              >
                {isResetting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Yes, delete everything
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarFooter>
    </>
  );
}
