'use client';

import {
  collection,
  writeBatch,
  getDocs,
  doc,
  addDoc,
  getFirestore,
} from 'firebase/firestore';
import type { Budget, ExampleTransaction, Expense } from '@/lib/types';
import { z } from 'zod';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { CATEGORIES } from '@/lib/categories';

// Note: revalidatePath is a server-only function and was removed.
// The app uses real-time listeners, so data will update automatically.

const ExpenseSchema = z.object({
  userId: z.string(),
  amount: z.number().positive('Amount must be positive.'),
  date: z.string().min(1, 'Date is required.'),
  description: z.string().min(1, 'Description is required.'),
  category: z.string().min(1, 'Category is required.'),
});

export async function addExpense(formData: FormData) {
  const firestore = getFirestore();
  const userId = formData.get('userId') as string;
  if (!userId) {
    return { errors: { _form: ['User is not authenticated.'] } };
  }

  const validatedFields = ExpenseSchema.safeParse({
    userId: userId,
    amount: parseFloat(formData.get('amount') as string),
    date: formData.get('date') as string,
    description: formData.get('description') as string,
    category: formData.get('category') as string,
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const expenseData = validatedFields.data;
  const expensesRef = collection(firestore, 'users', userId, 'expenses');

  addDoc(expensesRef, expenseData).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: expensesRef.path,
      operation: 'create',
      requestResourceData: expenseData,
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}

export async function saveBudgets(userId: string, data: Record<string, any>) {
  const firestore = getFirestore();
  if (!userId) {
    throw new Error('User not available');
  }

  const budgetsRef = collection(firestore, 'users', userId, 'budgets');
  const batch = writeBatch(firestore);

  // This operation requires read access, which might also be failing.
  // We'll wrap it just in case, though the primary error is likely on write.
  try {
    const existingBudgetsSnap = await getDocs(budgetsRef);
    existingBudgetsSnap.forEach((doc) => {
      batch.delete(doc.ref);
    });
  } catch (serverError: any) {
    const permissionError = new FirestorePermissionError({
      path: budgetsRef.path,
      operation: 'list', // This is for the getDocs call
    });
    errorEmitter.emit('permission-error', permissionError);
    // Stop execution if we can't even read the existing budgets to delete them.
    return;
  }

  const budgetsToSave: any[] = [];
  Object.entries(data).forEach(([key, value]) => {
    const amount = parseFloat(value as string);
    if (key.startsWith('budget-') && !isNaN(amount) && amount > 0) {
      const category = key.replace('budget-', '');
      const newBudgetRef = doc(budgetsRef, category);
      const budgetData = { category, amount };
      budgetsToSave.push(budgetData);
      batch.set(newBudgetRef, budgetData);
    }
  });

  batch.commit().catch(async (serverError) => {
    // This is the error handler for the write operation (set/delete).
    const permissionError = new FirestorePermissionError({
      path: budgetsRef.path,
      operation: 'write', // Batch can contain creates and deletes
      requestResourceData: budgetsToSave,
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}

export async function clearBudgets(userId: string) {
  const firestore = getFirestore();
  if (!userId) {
    throw new Error('User not available');
  }
  const budgetsRef = collection(firestore, 'users', userId, 'budgets');
  const batch = writeBatch(firestore);

  try {
    const snapshot = await getDocs(budgetsRef);
    snapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
  } catch (serverError: any) {
    const permissionError = new FirestorePermissionError({
      path: budgetsRef.path,
      operation: 'list',
    });
    errorEmitter.emit('permission-error', permissionError);
    return;
  }

  batch.commit().catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: budgetsRef.path,
      operation: 'delete',
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}

const ExampleSchema = z.object({
  description: z.string().min(1, 'Description is required.'),
  category: z.string().min(1, 'Category is required.'),
});

export async function addExample(userId: string, formData: FormData) {
  const firestore = getFirestore();
  if (!userId) {
    throw new Error('User not available');
  }
  const validatedFields = ExampleSchema.safeParse({
    description: formData.get('description') as string,
    category: formData.get('category') as string,
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const exampleData = validatedFields.data;
  const examplesRef = collection(firestore, 'users', userId, 'examples');

  addDoc(examplesRef, exampleData).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: examplesRef.path,
      operation: 'create',
      requestResourceData: exampleData,
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}

export async function resetAllData(userId: string) {
  const firestore = getFirestore();
  if (!userId) {
    throw new Error('User not available');
  }
  const batch = writeBatch(firestore);

  const expensesRef = collection(firestore, 'users', userId, 'expenses');
  const budgetsRef = collection(firestore, 'users', userId, 'budgets');
  const examplesRef = collection(firestore, 'users', userId, 'examples');

  const refs = [expensesRef, budgetsRef, examplesRef];

  for (const ref of refs) {
    try {
      const snapshot = await getDocs(ref);
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
    } catch (serverError: any) {
      // This will catch permission errors on the `getDocs` (list) calls
      const permissionError = new FirestorePermissionError({
        path: ref.path, // Correctly use the path of the ref that failed
        operation: 'list',
      });
      errorEmitter.emit('permission-error', permissionError);
      // Don't proceed to commit if we can't read
      return;
    }
  }

  // Commit the batch of deletions
  batch.commit().catch(async (serverError) => {
    // This will catch permission errors on the `delete` calls
    const permissionError = new FirestorePermissionError({
      path: `users/${userId}`, // Path for the overall delete operation
      operation: 'delete',
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}

export async function clearTransactions(userId: string) {
  const firestore = getFirestore();
  if (!userId) {
    throw new Error('User not available');
  }
  const expensesRef = collection(firestore, 'users', userId, 'expenses');
  const batch = writeBatch(firestore);

  try {
    const snapshot = await getDocs(expensesRef);
    snapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
  } catch (serverError: any) {
    const permissionError = new FirestorePermissionError({
      path: expensesRef.path,
      operation: 'list',
    });
    errorEmitter.emit('permission-error', permissionError);
    return;
  }

  batch.commit().catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: expensesRef.path,
      operation: 'delete',
    });
    errorEmitter.emit('permission-error', permissionError);
  });
}
