import { categoryStore, expenseStore } from '../store';
import { MonthlySummary, ReportEntry } from '../types';

// Money is summed in whole cents so that floating-point error cannot push a category over its limit.
function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function calculateMonthlyReport(month: string): MonthlySummary {
  const expenses = expenseStore.getAll().filter((e) => e.date.startsWith(month));

  const entries: ReportEntry[] = categoryStore.getAll().map((category) => {
    const spentCents = expenses
      .filter((e) => e.category_id === category.id)
      .reduce((sum, e) => sum + toCents(e.amount), 0);

    return {
      categoryId: category.id,
      categoryName: category.name,
      monthlyLimit: category.monthly_limit,
      spent: spentCents / 100,
      remaining: (toCents(category.monthly_limit) - spentCents) / 100,
    };
  });

  const totalSpent = entries.reduce((sum, entry) => sum + toCents(entry.spent), 0) / 100;

  return { month, entries, totalSpent };
}
