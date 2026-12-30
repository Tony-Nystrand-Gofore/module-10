import { Router, Request, Response } from 'express';
import { MonthlySummary } from '../types';
import { calculateMonthlyReport } from '../utils/report';

export const reportsRouter = Router();

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const INVALID_MONTH_ERROR = 'month is required and must be in YYYY-MM format';

function parseMonth(value: unknown): string | null {
  return typeof value === 'string' && MONTH_PATTERN.test(value) ? value : null;
}

// RFC 4180: quote fields containing a comma, quote or line break, and double any quotes.
function escapeCsvField(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(summary: MonthlySummary): string {
  const header = ['category', 'limit', 'spent', 'remaining'];
  const rows = summary.entries.map((e) => [e.categoryName, e.monthlyLimit, e.spent, e.remaining]);

  return [header, ...rows].map((row) => row.map(escapeCsvField).join(',')).join('\r\n') + '\r\n';
}

reportsRouter.get('/monthly', (req: Request, res: Response) => {
  const month = parseMonth(req.query.month);

  if (!month) {
    res.status(400).json({ error: INVALID_MONTH_ERROR });
    return;
  }

  res.json(calculateMonthlyReport(month));
});

reportsRouter.get('/monthly/export', (req: Request, res: Response) => {
  const month = parseMonth(req.query.month);

  if (!month) {
    res.status(400).json({ error: INVALID_MONTH_ERROR });
    return;
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="report-${month}.csv"`);
  res.send(toCsv(calculateMonthlyReport(month)));
});
