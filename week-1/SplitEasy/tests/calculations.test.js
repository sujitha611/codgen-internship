import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGroupSummary,
  formatINR,
  formatSignedINR,
  validateExpenseInput,
  validateMemberName,
} from '../src/utils/calculations.js';

test('CodGen Week 1 scenario: Aman 900, Riya 300, Karan 0', () => {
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
  assert.equal(aman.status, 'receive');
  assert.equal(formatSignedINR(aman.balance), '+₹500');

  assert.equal(riya.paid, 300);
  assert.equal(riya.balance, -100);
  assert.equal(riya.status, 'pay');
  assert.equal(formatSignedINR(riya.balance), '-₹100');

  assert.equal(karan.paid, 0);
  assert.equal(karan.balance, -400);
  assert.equal(karan.status, 'pay');
  assert.equal(formatSignedINR(karan.balance), '-₹400');

  assert.deepEqual(summary.settlements, [
    {
      fromId: 'm3',
      fromName: 'Karan',
      toId: 'm1',
      toName: 'Aman',
      amount: 400,
    },
    {
      fromId: 'm2',
      fromName: 'Riya',
      toId: 'm1',
      toName: 'Aman',
      amount: 100,
    },
  ]);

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
  assert.equal(validateMemberName('  Aman  ', existing).valid, false);

  const validNext = validateMemberName('  Karan  ', existing);
  assert.equal(validNext.valid, true);
  assert.equal(validNext.normalizedName, 'Karan');

  const fullGroup = [
    { id: '1', name: 'A' },
    { id: '2', name: 'B' },
    { id: '3', name: 'C' },
    { id: '4', name: 'D' },
    { id: '5', name: 'E' },
    { id: '6', name: 'F' },
  ];
  assert.equal(validateMemberName('G', fullGroup).valid, false);
});

test('Expense validation enforces >= 2 members, valid amount, description, and payer', () => {
  const oneMember = [{ id: '1', name: 'Aman' }];
  assert.equal(
    validateExpenseInput({
      description: 'Tea',
      amount: '50',
      paidBy: '1',
      members: oneMember,
    }).valid,
    false
  );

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
      amount: '-45',
      paidBy: '1',
      members: twoMembers,
    }).valid,
    false
  );

  assert.equal(
    validateExpenseInput({
      description: 'Lunch',
      amount: '250',
      paidBy: 'unknown',
      members: twoMembers,
    }).valid,
    false
  );

  const validResult = validateExpenseInput({
    description: '  Lunch  ',
    amount: '250.5',
    paidBy: '2',
    members: twoMembers,
  });
  assert.equal(validResult.valid, true);
  assert.equal(validResult.normalizedDescription, 'Lunch');
  assert.equal(validResult.parsedAmount, 250.5);
});
