import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/index';
import { useLoopbackServer } from './helpers/loopbackServer';
import { categoryStore, expenseStore } from '../src/store';

const server = useLoopbackServer(app);

// expenseStore.reset() clears the whole store, categories included.
beforeEach(() => {
  expenseStore.reset();
});

const invalidQueries = [
  '',
  '?month=',
  '?month=2024-3',
  '?month=2024-13',
  '?month=2024-00',
  '?month=2024-03-01',
  '?month=2024-03&month=2024-04',
];

function seedFood(): number {
  const food = categoryStore.create({ name: 'Food', monthly_limit: 400 });
  expenseStore.create({ description: 'Lunch', amount: 12.5, date: '2024-03-05', category_id: food.id });
  return food.id;
}

describe('GET /reports/monthly', () => {
  it('returns the monthly summary', async () => {
    const categoryId = seedFood();

    const res = await request(server()).get('/reports/monthly?month=2024-03');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      month: '2024-03',
      entries: [{ categoryId, categoryName: 'Food', monthlyLimit: 400, spent: 12.5, remaining: 387.5 }],
      totalSpent: 12.5,
    });
  });

  it.each(invalidQueries)('returns 400 for the query "%s"', async (query) => {
    const res = await request(server()).get(`/reports/monthly${query}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('GET /reports/monthly/export', () => {
  it('returns the report as a CSV attachment', async () => {
    seedFood();

    const res = await request(server()).get('/reports/monthly/export?month=2024-03');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toBe('attachment; filename="report-2024-03.csv"');
    expect(res.text).toBe('category,limit,spent,remaining\r\nFood,400,12.5,387.5\r\n');
  });

  it('quotes category names containing commas, quotes or line breaks', async () => {
    categoryStore.create({ name: 'Food, drink', monthly_limit: 1 });
    categoryStore.create({ name: 'The "fun" one', monthly_limit: 2 });
    categoryStore.create({ name: 'Two\nlines', monthly_limit: 3 });

    const res = await request(server()).get('/reports/monthly/export?month=2024-03');

    expect(res.text).toBe(
      'category,limit,spent,remaining\r\n' +
        '"Food, drink",1,0,1\r\n' +
        '"The ""fun"" one",2,0,2\r\n' +
        '"Two\nlines",3,0,3\r\n'
    );
  });

  it.each(invalidQueries)('returns 400 for the query "%s"', async (query) => {
    const res = await request(server()).get(`/reports/monthly/export${query}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});
