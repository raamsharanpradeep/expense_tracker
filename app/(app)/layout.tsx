'use client';

import { AppSidebar } from '@/components/app/app-sidebar';
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
  SidebarHeader,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { RefreshProvider } from '@/hooks/use-refresh';
import { Wallet } from 'lucide-react';

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RefreshProvider>
      <SidebarProvider>
        <div className="flex min-h-screen">
          <Sidebar>
            <AppSidebar />
          </Sidebar>
          <SidebarInset className="flex-1">
            <header className="flex h-14 items-center gap-4 border-b bg-background px-6">
              <SidebarTrigger className="md:hidden" />
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-3 md:hidden">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <h1 className="font-headline text-xl font-bold">
                    Expense Tracker
                  </h1>
                </div>
                <div className="flex-1" />
              </div>
            </header>
            <main className="flex-1 p-4 md:p-8">{children}</main>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </RefreshProvider>
  );
}

export default AppLayout;
