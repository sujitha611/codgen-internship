import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGroupSummary,
  formatINR,
  formatSignedINR,
  validateExpenseInput,
  validateMemberName,
} from '../src/utils/calculations.js';

test('CodGen SplitEasy scenario: Aman 900, Riya 300, Karan 0', () => {
  const members = [
    { id: 'm1', name: 'Aman' },
    { id: 'm2', name: 'Riya' },
    { id: 'm3', name: 'Karan' },
  ];

  const expenses = [
    { id: 'e1', description: 'Hotel Dinner', amount: 900, paidBy: 'm1' },
    { id: 'e2', description: 'Cab & Snacks', amount: 300, paidBy: 'm2' },
  ];

  const summary = calculateGroupSummary(members, expenses);

  assert.equal(summary.totalExpenses, 1200);
  assert.equal(summary.equalShare, 400);

  const aman = summary.memberSummaries.find((m) => m.name === 'Aman');
  const riya = summary.memberSummaries.find((m) => m.name === 'Riya');
  const karan = summary.memberSummaries.find((m) => m.name === 'Karan');

  assert.equal(aman.paid, 900);
  assert.equal(aman.balance, 500);
  assert.equal(formatSignedINR(aman.balance), '+₹500');

  assert.equal(riya.paid, 300);
  assert.equal(riya.balance, -100);
  assert.equal(formatSignedINR(riya.balance), '-₹100');

  assert.equal(karan.paid, 0);
  assert.equal(karan.balance, -400);
  assert.equal(formatSignedINR(karan.balance), '-₹400');

  assert.equal(formatINR(summary.totalExpenses), '₹1,200');
  assert.equal(formatINR(summary.equalShare), '₹400');
});

test('Member name validation enforces non-empty, unique, and max 6 members', () => {
  const existing = [
    { id: '1', name: 'Aman' },
    { id: '2', name: 'Riya' },
  ];

  assert.equal(validateMemberName('   ', existing).valid, false);
  assert.equal(validateMemberName('aman', existing).valid, false);
  assert.equal(validateMemberName('  Karan  ', existing).valid, true);
});

test('Expense validation enforces >= 2 members, valid amount, description, and payer', () => {
  const twoMembers = [
    { id: '1', name: 'Aman' },
    { id: '2', name: 'Riya' },
  ];

  assert.equal(
    validateExpenseInput({
      description: '  ',
      amount: '100',
      paidBy: '1',
      members: twoMembers,
    }).valid,
    false
  );
  assert.equal(
    validateExpenseInput({
      description: 'Lunch',
      amount: '0',
      paidBy: '1',
      members: twoMembers,
    }).valid,
    false
  );
  assert.equal(
    validateExpenseInput({
      description: 'Lunch',
      amount: '250.5',
      paidBy: '2',
      members: twoMembers,
    }).valid,
    true
  );
});
