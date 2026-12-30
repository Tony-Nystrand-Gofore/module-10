import { describe, it, expect, beforeEach } from 'vitest';
import { categoryStore, expenseStore } from '../src/store';
import { calculateMonthlyReport } from '../src/utils/report';

// expenseStore.reset() clears the whole store, categories included.
beforeEach(() => {
  expenseStore.reset();
});

describe('calculateMonthlyReport', () => {
  it('calculates spent and remaining for expenses in two categories', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 400 });
    const transport = categoryStore.create({ name: 'Transport', monthly_limit: 250 });
    expenseStore.create({ description: 'Lunch', amount: 12.5, date: '2024-03-05', category_id: food.id });
    expenseStore.create({ description: 'Dinner', amount: 25.5, date: '2024-03-06', category_id: food.id });
    expenseStore.create({ description: 'Bus', amount: 30, date: '2024-03-07', category_id: transport.id });

    const report = calculateMonthlyReport('2024-03');

    expect(report).toEqual({
      month: '2024-03',
      entries: [
        { categoryId: food.id, categoryName: 'Food', monthlyLimit: 400, spent: 38, remaining: 362 },
        { categoryId: transport.id, categoryName: 'Transport', monthlyLimit: 250, spent: 30, remaining: 220 },
      ],
      totalSpent: 68,
    });
  });

  it('returns spent of 0 for every category in a month with no expenses', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 400 });
    const transport = categoryStore.create({ name: 'Transport', monthly_limit: 250 });
    expenseStore.create({ description: 'Lunch', amount: 12.5, date: '2024-03-05', category_id: food.id });

    const report = calculateMonthlyReport('2024-04');

    expect(report).toEqual({
      month: '2024-04',
      entries: [
        { categoryId: food.id, categoryName: 'Food', monthlyLimit: 400, spent: 0, remaining: 400 },
        { categoryId: transport.id, categoryName: 'Transport', monthlyLimit: 250, spent: 0, remaining: 250 },
      ],
      totalSpent: 0,
    });
  });

  it('returns a negative remaining when expenses exceed the monthly limit', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 100 });
    expenseStore.create({ description: 'Groceries', amount: 80, date: '2024-03-05', category_id: food.id });
    expenseStore.create({ description: 'Dinner', amount: 45, date: '2024-03-20', category_id: food.id });

    const report = calculateMonthlyReport('2024-03');

    expect(report.entries[0].spent).toBe(125);
    expect(report.entries[0].remaining).toBe(-25);
  });

  it('includes the first and last day of the month and excludes other months and years', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 400 });
    expenseStore.create({ description: 'Day before', amount: 1, date: '2024-02-29', category_id: food.id });
    expenseStore.create({ description: 'First day', amount: 10, date: '2024-03-01', category_id: food.id });
    expenseStore.create({ description: 'Last day', amount: 20, date: '2024-03-31', category_id: food.id });
    expenseStore.create({ description: 'Day after', amount: 2, date: '2024-04-01', category_id: food.id });
    expenseStore.create({ description: 'Year earlier', amount: 4, date: '2023-03-15', category_id: food.id });

    const report = calculateMonthlyReport('2024-03');

    expect(report.entries[0].spent).toBe(30);
    expect(report.totalSpent).toBe(30);
  });

  it('leaves uncategorized expenses out of the entries and totalSpent', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 400 });
    expenseStore.create({ description: 'Lunch', amount: 10, date: '2024-03-05', category_id: food.id });
    expenseStore.create({ description: 'Unsorted', amount: 99, date: '2024-03-06' });

    const report = calculateMonthlyReport('2024-03');

    expect(report.entries).toHaveLength(1);
    expect(report.entries[0].spent).toBe(10);
    expect(report.totalSpent).toBe(10);
  });

  it('returns no entries and a total of 0 when there are no categories', () => {
    expect(calculateMonthlyReport('2024-03')).toEqual({ month: '2024-03', entries: [], totalSpent: 0 });
  });

  it('does not report a category exactly on its limit as over budget', () => {
    const food = categoryStore.create({ name: 'Food', monthly_limit: 0.3 });
    expenseStore.create({ description: 'Gum', amount: 0.1, date: '2024-03-05', category_id: food.id });
    expenseStore.create({ description: 'Mint', amount: 0.2, date: '2024-03-06', category_id: food.id });

    const report = calculateMonthlyReport('2024-03');

    expect(report.entries[0].spent).toBe(0.3);
    expect(report.entries[0].remaining).toBe(0);
    expect(report.totalSpent).toBe(0.3);
  });
});
