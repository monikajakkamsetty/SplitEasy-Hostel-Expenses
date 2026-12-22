import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSettlements,
  calculateSummary,
  formatAmount,
  sortExpensesByDate,
} from '../src/utils/splitLogic.js';

test('PDF example produces exact totals and balances', () => {
  const people = ['Aman', 'Riya', 'Karan'];
  const expenses = [
    { _id: '1', description: 'Dinner', amount: 900, paidBy: 'Aman' },
    { _id: '2', description: 'Snacks', amount: 300, paidBy: 'Riya' },
  ];

  const summary = calculateSummary(people, expenses);

  assert.equal(summary.totalSpent, 1200);
  assert.equal(summary.equalSharePerPerson, 400);
  assert.equal(summary.expenseCount, 2);
  assert.equal(summary.hasCustomSplits, false);

  const byName = Object.fromEntries(summary.balances.map((b) => [b.name, b]));
  assert.equal(byName.Aman.balance, 500);
  assert.equal(byName.Aman.status, 'owed');
  assert.equal(byName.Riya.balance, -100);
  assert.equal(byName.Riya.status, 'owes');
  assert.equal(byName.Karan.balance, -400);
  assert.equal(byName.Karan.status, 'owes');

  assert.deepEqual(calculateSettlements(summary.balances), [
    { from: 'Karan', to: 'Aman', amount: 400 },
    { from: 'Riya', to: 'Aman', amount: 100 },
  ]);
});

test('sortExpensesByDate sorts newest first and oldest first accurately', () => {
  const items = [
    { _id: 'a', description: 'Older', date: '2026-12-18T10:00:00.000Z' },
    { _id: 'b', description: 'Newest', date: '2026-12-22T10:00:00.000Z' },
    { _id: 'c', description: 'Middle', date: '2026-12-20T10:00:00.000Z' },
  ];

  assert.deepEqual(
    sortExpensesByDate(items, 'newest').map((i) => i.description),
    ['Newest', 'Middle', 'Older']
  );
  assert.deepEqual(
    sortExpensesByDate(items, 'oldest').map((i) => i.description),
    ['Older', 'Middle', 'Newest']
  );
});

test('formatAmount formats whole numbers and decimals cleanly', () => {
  assert.equal(formatAmount(1200, '₹'), '₹1,200');
  assert.equal(formatAmount(125.5, '₹'), '₹125.50');
  assert.equal(formatAmount(-400, '$'), '-$400');
});
