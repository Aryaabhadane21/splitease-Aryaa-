import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSettlements,
  computeGroupBalances,
  roundToTwo,
} from '../utils/settlements.js';

/**
 * Helper to verify that applying all generated payments brings every member's balance to 0
 * (within 1 cent tolerance for indivisible odd splits like 100 / 3).
 */
function applyPaymentsAndAssertSettled(members, expenses, payments, tolerance = 0.01) {
  const { balances } = computeGroupBalances(members, expenses);
  const finalBalances = new Map(balances.map((b) => [b.name, b.balance]));

  for (const p of payments) {
    assert(p.amount >= 0.01, `Payment amount should be >= 0.01, got ${p.amount}`);
    assert.notStrictEqual(p.from, p.to, 'A member should never pay themselves');
    finalBalances.set(p.from, roundToTwo(finalBalances.get(p.from) + p.amount));
    finalBalances.set(p.to, roundToTwo(finalBalances.get(p.to) - p.amount));
  }

  for (const [name, bal] of finalBalances.entries()) {
    assert(
      Math.abs(bal) <= tolerance,
      `Expected ${name}'s balance after settlements to be ~0, got ${bal}`
    );
  }
}

describe('calculateSettlements (Week 4 Settle-Up Logic)', () => {
  it('Case 1: Three people (Aman 900, Riya 300, Karan 0)', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const expenses = [
      { description: 'Dinner', amount: 900, paidBy: 'Aman' },
      { description: 'Snacks', amount: 300, paidBy: 'Riya' },
    ];

    const payments = calculateSettlements(members, expenses);

    assert.deepStrictEqual(payments, [
      { from: 'Karan', to: 'Aman', amount: 400 },
      { from: 'Riya', to: 'Aman', amount: 100 },
    ]);
    assert(payments.length <= members.length - 1);
    applyPaymentsAndAssertSettled(members, expenses, payments, 0);
  });

  it('Case 2: Four people (A 1000, B 600, C 0, D 0) -> 3 payments bringing everyone to 0', () => {
    const members = ['A', 'B', 'C', 'D'];
    const expenses = [
      { description: 'Stay', amount: 1000, paidBy: 'A' },
      { description: 'Travel', amount: 600, paidBy: 'B' },
    ];

    const payments = calculateSettlements(members, expenses);

    assert.strictEqual(payments.length, 3);
    applyPaymentsAndAssertSettled(members, expenses, payments, 0);
  });

  it('Case 3: Already even -> everyone paid the same amount, no payments', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const expenses = [
      { description: 'Lunch', amount: 300, paidBy: 'Aman' },
      { description: 'Coffee', amount: 300, paidBy: 'Riya' },
      { description: 'Tickets', amount: 300, paidBy: 'Karan' },
    ];

    const payments = calculateSettlements(members, expenses);

    assert.deepStrictEqual(payments, []);
    applyPaymentsAndAssertSettled(members, expenses, payments, 0);
  });

  it('Case 4: No expenses -> no payments and no crash', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    const payments = calculateSettlements(members, []);

    assert.deepStrictEqual(payments, []);
    assert.deepStrictEqual(calculateSettlements([], []), []);
  });

  it('Case 5: Handles decimal rounding cleanly without fake sub-cent payments', () => {
    const members = ['A', 'B', 'C'];
    const expenses = [{ description: 'Pizza', amount: 100, paidBy: 'A' }];

    const payments = calculateSettlements(members, expenses);

    assert.strictEqual(payments.length, 2);
    for (const p of payments) {
      assert.strictEqual(p.amount, 33.33);
    }
    applyPaymentsAndAssertSettled(members, expenses, payments, 0.01);
  });

  it('Case 6: Supports unequal splits via sharedBy (Stretch Goal)', () => {
    const members = ['Aman', 'Riya', 'Karan'];
    // Aman pays 600 split ONLY between Aman and Riya (300 each); Karan owes 0
    const expenses = [
      {
        description: 'Boat Ride',
        amount: 600,
        paidBy: 'Aman',
        sharedBy: ['Aman', 'Riya'],
      },
    ];

    const payments = calculateSettlements(members, expenses);

    assert.deepStrictEqual(payments, [{ from: 'Riya', to: 'Aman', amount: 300 }]);
    applyPaymentsAndAssertSettled(members, expenses, payments, 0);
  });
});
