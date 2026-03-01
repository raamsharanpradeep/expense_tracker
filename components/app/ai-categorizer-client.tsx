'use client';

import { useState, useTransition, useEffect } from 'react';
import { categorizeTransaction } from '@/ai/flows/categorize-transaction';
import { addExample } from '@/firebase/firestore/mutations';
import type { ExampleTransaction } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { CATEGORIES, CATEGORY_MAP } from '@/lib/categories';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { useUser } from '@/firebase';

export function AiCategorizerClient({
  initialExamples,
}: {
  initialExamples: ExampleTransaction[];
}) {
  const [examples, setExamples] =
    useState<ExampleTransaction[]>(initialExamples);
  const [newExampleDesc, setNewExampleDesc] = useState('');
  const [newExampleCat, setNewExampleCat] = useState('');
  const [toCategorize, setToCategorize] = useState('');
  const [result, setResult] = useState('');
  const [isCategorizing, startCategorizeTransition] = useTransition();
  const [isAdding, startAddTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();

  const userId = user?.uid;

  useEffect(() => {
    setExamples(initialExamples);
  }, [initialExamples]);

  const handleAddExample = async () => {
    if (!newExampleDesc || !newExampleCat) {
      toast({
        title: 'Missing Fields',
        description: 'Please provide a description and category.',
        variant: 'destructive',
      });
      return;
    }
    if (!userId) {
      toast({
        title: 'Error',
        description: 'You must be logged in to add an example.',
        variant: 'destructive',
      });
      return;
    }

    const formData = new FormData();
    formData.append('description', newExampleDesc);
    formData.append('category', newExampleCat);

    startAddTransition(async () => {
      const res = await addExample(userId, formData);
      if (res?.errors) {
        toast({
          title: 'Error',
          description: 'Could not add example.',
          variant: 'destructive',
        });
      } else {
        // No longer need to manually update state, useCollection will do it
        setNewExampleDesc('');
        setNewExampleCat('');
        toast({
          title: 'Example Added',
          description: 'The AI will now use this for categorization.',
        });
      }
    });
  };

  const handleCategorize = () => {
    if (!toCategorize) {
      toast({
        title: 'Missing Description',
        description: 'Please enter a transaction to categorize.',
        variant: 'destructive',
      });
      return;
    }
    if (examples.length === 0) {
      toast({
        title: 'No Training Data',
        description: 'Please add at least one example before using the AI.',
        variant: 'destructive',
      });
      return;
    }

    setResult('');
    startCategorizeTransition(async () => {
      try {
        const res = await categorizeTransaction({
          description: toCategorize,
          exampleTransactions: examples,
        });
        setResult(res.category);
      } catch (error) {
        console.error(error);
        toast({
          title: 'AI Error',
          description: 'Could not categorize transaction.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Wand2 />
            Train the AI
          </CardTitle>
          <CardDescription>
            Add examples of transactions and their categories. The more examples
            you provide, the smarter the AI becomes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="New transaction description"
                  value={newExampleDesc}
                  onChange={(e) => setNewExampleDesc(e.target.value)}
                />
                <Select value={newExampleCat} onValueChange={setNewExampleCat}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAddExample}
                disabled={isAdding}
                className="w-full"
              >
                {isAdding && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Add Training Example
              </Button>
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              Current Training Data ({examples.length})
            </p>
            <ScrollArea className="h-64">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {examples.length > 0 ? (
                    examples.map((ex) => (
                      <TableRow key={ex.id}>
                        <TableCell>{ex.description}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {CATEGORY_MAP[ex.category]?.label || ex.category}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center">
                        No examples yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Sparkles />
            Categorize a Transaction
          </CardTitle>
          <CardDescription>
            Enter a new transaction description and let the AI categorize it for
            you based on the examples you've provided.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              placeholder="e.g., 'Monthly Spotify subscription'"
              value={toCategorize}
              onChange={(e) => setToCategorize(e.target.value)}
            />
            {result && (
              <div className="rounded-lg border bg-muted p-4">
                <p className="text-sm text-muted-foreground">
                  Suggested Category:
                </p>
                <p className="text-lg font-bold font-headline">
                  {CATEGORY_MAP[result as keyof typeof CATEGORY_MAP]?.label ||
                    result}
                </p>
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleCategorize}
            disabled={isCategorizing}
            className="w-full"
          >
            {isCategorizing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            Categorize
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
