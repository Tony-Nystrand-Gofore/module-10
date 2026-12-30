import { useEffect, useState } from 'react';
import { Category, Expense, MonthlySummary } from '../types';

interface Props {
  month?: string;
  // The report is calculated by the backend; a change to either list means it must be fetched again.
  expenses: Expense[];
  categories: Category[];
}

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function ReportView({ month = currentMonth(), expenses, categories }: Props) {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Ignore responses that arrive after a newer request has started or the view has unmounted.
    let ignore = false;

    async function fetchReport() {
      try {
        const res = await fetch(`http://localhost:3001/reports/monthly?month=${month}`);
        if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
        const body: MonthlySummary = await res.json();
        if (ignore) return;
        setSummary(body);
        setError('');
      } catch {
        if (!ignore) setError('Failed to load report.');
      }
    }

    fetchReport();
    return () => {
      ignore = true;
    };
  }, [month, expenses, categories]);

  function renderReport() {
    if (error) return <p style={{ color: '#ef4444', fontSize: '0.875rem' }}>{error}</p>;
    if (!summary || summary.month !== month) return <p style={{ color: '#6b7280' }}>Loading report…</p>;
    if (summary.entries.length === 0) return <p style={{ color: '#6b7280' }}>No categories to report on.</p>;

    return (
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
            <th style={{ padding: '0.5rem 0' }}>Category</th>
            <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Limit</th>
            <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Spent</th>
            <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Remaining</th>
            <th style={{ padding: '0.5rem 0', textAlign: 'right' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {summary.entries.map((entry) => {
            const overBudget = entry.spent > entry.monthlyLimit;
            return (
              <tr key={entry.categoryId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '0.5rem 0' }}>{entry.categoryName}</td>
                <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>€{entry.monthlyLimit.toFixed(2)}</td>
                <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>€{entry.spent.toFixed(2)}</td>
                <td style={{ padding: '0.5rem 0', textAlign: 'right', color: overBudget ? '#ef4444' : 'inherit' }}>
                  €{entry.remaining.toFixed(2)}
                </td>
                <td
                  style={{
                    padding: '0.5rem 0',
                    textAlign: 'right',
                    fontSize: '0.875rem',
                    color: overBudget ? '#ef4444' : '#16a34a',
                  }}
                >
                  {overBudget ? 'Over budget' : 'Under budget'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <div style={{ marginTop: '2rem', marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1rem', marginTop: 0, marginBottom: '0.75rem' }}>Monthly report ({month})</h2>
      {renderReport()}
      <a
        href={`http://localhost:3001/reports/monthly/export?month=${month}`}
        style={{ color: '#2563eb', fontSize: '0.875rem' }}
      >
        Download CSV
      </a>
    </div>
  );
}
