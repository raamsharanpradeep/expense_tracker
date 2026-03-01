'use client';

import { useState, useTransition } from 'react';
import { generateSavingsTips } from '@/ai/flows/savings-tips';
import type { Expense } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Lightbulb, Loader2 } from 'lucide-react';
import { CATEGORY_MAP } from '@/lib/categories';
import { useToast } from '@/hooks/use-toast';

interface Tip {
  category: string;
  title: string;
  description: string;
}

export function SavingsClient({ expenses }: { expenses: Expense[] }) {
  const [tips, setTips] = useState<Tip[]>([]);
  const [isGenerating, startGenerateTransition] = useTransition();
  const { toast } = useToast();

  const handleGenerateTips = () => {
    if (expenses.length < 5) {
      toast({
        title: 'Not Enough Data',
        description: 'You need at least 5 expenses for the AI to provide good tips.',
        variant: 'destructive',
      });
      return;
    }

    startGenerateTransition(async () => {
      try {
        const result = await generateSavingsTips({
          expenses: expenses.map((e) => ({
            category: e.category,
            amount: e.amount,
            description: e.description,
          })),
        });
        setTips(result.tips);
      } catch (error) {
        console.error(error);
        toast({
          title: 'AI Error',
          description: 'Could not generate savings tips.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card className="text-center">
        <CardHeader>
          <CardTitle>Get Personalized Savings Tips</CardTitle>
          <CardDescription>
            Click the button below to use AI to analyze your spending and get
            custom-tailored advice on how to save money.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGenerateTips} disabled={isGenerating}>
            {isGenerating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Lightbulb className="mr-2 h-4 w-4" />
            )}
            Generate My Tips
          </Button>
        </CardContent>
      </Card>

      {isGenerating && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 w-3/4 rounded bg-muted"></div>
                <div className="flex items-center gap-2 pt-2">
                  <div className="h-6 w-6 rounded-full bg-muted"></div>
                  <div className="h-4 w-1/4 rounded bg-muted"></div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 w-full rounded bg-muted"></div>
                  <div className="h-4 w-5/6 rounded bg-muted"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tips.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tips.map((tip, index) => {
            const categoryInfo = CATEGORY_MAP[tip.category];
            const Icon = categoryInfo?.icon;
            return (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="font-headline text-xl">{tip.title}</CardTitle>
                  {categoryInfo && (
                    <div className="flex items-center gap-2 pt-2 text-sm text-muted-foreground">
                      {Icon && <Icon className="h-4 w-4" />}
                      <span>{categoryInfo.label}</span>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/80">{tip.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
