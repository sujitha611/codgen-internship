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
    { id: 'Aman', name: 'Aman' },
    { id: 'Riya', name: 'Riya' },
    { id: 'Karan', name: 'Karan' },
  ];

  const expenses = [
    { id: 'e1', description: 'Hotel Dinner', amount: 900, paidBy: 'Aman' },
    { id: 'e2', description: 'Cab & Snacks', amount: 300, paidBy: 'Riya' },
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
  const existing = ['Aman', 'Riya'];

  assert.equal(validateMemberName('   ', existing).valid, false);
  assert.equal(validateMemberName('aman', existing).valid, false);
  assert.equal(validateMemberName('  Karan  ', existing).valid, true);
  assert.equal(
    validateMemberName('G', ['A', 'B', 'C', 'D', 'E', 'F']).valid,
    false
  );
});

test('Expense validation enforces >= 2 members, valid amount, description, and payer', () => {
  const members = [
    { id: 'Aman', name: 'Aman' },
    { id: 'Riya', name: 'Riya' },
  ];

  assert.equal(
    validateExpenseInput({
      description: '  ',
      amount: '100',
      paidBy: 'Aman',
      members,
    }).valid,
    false
  );
  assert.equal(
    validateExpenseInput({
      description: 'Lunch',
      amount: '0',
      paidBy: 'Aman',
      members,
    }).valid,
    false
  );
  assert.equal(
    validateExpenseInput({
      description: 'Lunch',
      amount: '250.5',
      paidBy: 'Riya',
      members,
    }).valid,
    true
  );
});
