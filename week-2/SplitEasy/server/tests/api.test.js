import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import Person from '../src/models/Person.js';
import Expense from '../src/models/Expense.js';

/**
 * In-memory store backing Mongoose model methods for fast, deterministic
 * API route + validation + cascade-delete tests without needing a live DB.
 */
const peopleStore = new Map();
const expenseStore = new Map();

function makePersonDoc(record) {
  return {
    _id: record._id,
    id: record._id.toString(),
    name: record.name,
    createdAt: record.createdAt,
    toJSON() {
      return {
        _id: record._id.toString(),
        id: record._id.toString(),
        name: record.name,
        createdAt: record.createdAt,
      };
    },
  };
}

function makeExpenseDoc(record) {
  const doc = {
    _id: record._id,
    description: record.description,
    amount: record.amount,
    paidBy: record.paidBy,
    date: record.date,
    createdAt: record.createdAt,
    async populate() {
      return doc;
    },
    async save() {
      record.description = doc.description;
      record.amount = doc.amount;
      record.paidBy = doc.paidBy;
      record.date = doc.date;
      expenseStore.set(record._id.toString(), record);
      return doc;
    },
    toJSON() {
      const person = peopleStore.get(String(doc.paidBy));
      return {
        _id: record._id.toString(),
        id: record._id.toString(),
        description: doc.description,
        amount: doc.amount,
        paidBy: String(doc.paidBy),
        paidByName: person ? person.name : undefined,
        date: doc.date,
        createdAt: doc.createdAt,
      };
    },
  };
  return doc;
}

Person.find = () => ({
  sort() {
    return Promise.resolve(
      Array.from(peopleStore.values())
        .sort((a, b) => a.createdAt - b.createdAt)
        .map(makePersonDoc)
    );
  },
});

Person.findOne = async (query) => {
  if (query?.name instanceof RegExp) {
    for (const person of peopleStore.values()) {
      if (query.name.test(person.name)) {
        return makePersonDoc(person);
      }
    }
  }
  return null;
};

Person.findById = async (id) => {
  const rec = peopleStore.get(String(id));
  return rec ? makePersonDoc(rec) : null;
};

Person.create = async ({ name }) => {
  const _id = new mongoose.Types.ObjectId();
  const record = { _id, name, createdAt: new Date() };
  peopleStore.set(_id.toString(), record);
  return makePersonDoc(record);
};

Person.findByIdAndDelete = async (id) => {
  const key = String(id);
  const existing = peopleStore.get(key);
  if (!existing) return null;
  peopleStore.delete(key);
  return makePersonDoc(existing);
};

Expense.find = () => ({
  populate() {
    return {
      sort() {
        return Promise.resolve(
          Array.from(expenseStore.values())
            .sort((a, b) => b.date - a.date || b.createdAt - a.createdAt)
            .map(makeExpenseDoc)
        );
      },
    };
  },
});

Expense.findById = async (id) => {
  const rec = expenseStore.get(String(id));
  return rec ? makeExpenseDoc(rec) : null;
};

Expense.create = async ({ description, amount, paidBy, date }) => {
  const _id = new mongoose.Types.ObjectId();
  const now = new Date();
  const record = {
    _id,
    description,
    amount,
    paidBy: String(paidBy),
    date: date || now,
    createdAt: now,
  };
  expenseStore.set(_id.toString(), record);
  return makeExpenseDoc(record);
};

Expense.findByIdAndDelete = async (id) => {
  const key = String(id);
  const existing = expenseStore.get(key);
  if (!existing) return null;
  expenseStore.delete(key);
  return makeExpenseDoc(existing);
};

Expense.deleteMany = async ({ paidBy }) => {
  let deletedCount = 0;
  for (const [key, rec] of expenseStore.entries()) {
    if (String(rec.paidBy) === String(paidBy)) {
      expenseStore.delete(key);
      deletedCount += 1;
    }
  }
  return { deletedCount };
};

const app = createApp();

beforeEach(() => {
  peopleStore.clear();
  expenseStore.clear();
});

test('People API: GET, POST, DELETE, duplicate check, 400 invalid ID, 404 missing ID', async () => {
  const emptyRes = await request(app).post('/api/people').send({ name: '   ' });
  assert.equal(emptyRes.status, 400);

  const amanRes = await request(app).post('/api/people').send({ name: '  Aman  ' });
  assert.equal(amanRes.status, 201);
  assert.equal(amanRes.body.name, 'Aman');

  const riyaRes = await request(app).post('/api/people').send({ name: 'Riya' });
  assert.equal(riyaRes.status, 201);

  const dupRes = await request(app).post('/api/people').send({ name: 'aman' });
  assert.equal(dupRes.status, 400);

  const listRes = await request(app).get('/api/people');
  assert.equal(listRes.status, 200);
  assert.deepEqual(
    listRes.body.map((p) => p.name),
    ['Aman', 'Riya']
  );

  const badIdRes = await request(app).delete('/api/people/invalid-id');
  assert.equal(badIdRes.status, 400);

  const twelveCharBadId = await request(app).delete('/api/people/unknown-name');
  assert.equal(twelveCharBadId.status, 400);

  const missingId = new mongoose.Types.ObjectId().toString();
  const notFoundRes = await request(app).delete(`/api/people/${missingId}`);
  assert.equal(notFoundRes.status, 404);
});

test('Expense API: GET, POST, PUT, DELETE, validations, and cascade delete on person deletion', async () => {
  const aman = (await request(app).post('/api/people').send({ name: 'Aman' })).body;
  const riya = (await request(app).post('/api/people').send({ name: 'Riya' })).body;
  const karan = (await request(app).post('/api/people').send({ name: 'Karan' })).body;

  // Missing description -> 400
  const missingDesc = await request(app).post('/api/expenses').send({
    description: '  ',
    amount: 500,
    paidBy: aman.id,
  });
  assert.equal(missingDesc.status, 400);

  // Amount <= 0 -> 400
  const zeroAmount = await request(app).post('/api/expenses').send({
    description: 'Snacks',
    amount: 0,
    paidBy: aman.id,
  });
  assert.equal(zeroAmount.status, 400);

  const negAmount = await request(app).post('/api/expenses').send({
    description: 'Snacks',
    amount: -50,
    paidBy: aman.id,
  });
  assert.equal(negAmount.status, 400);

  // Unknown person -> 400
  const unknownId = new mongoose.Types.ObjectId().toString();
  const unknownPerson = await request(app).post('/api/expenses').send({
    description: 'Dinner',
    amount: 900,
    paidBy: unknownId,
  });
  assert.equal(unknownPerson.status, 400);

  // Create valid Week 1 test expenses
  const exp1 = (
    await request(app).post('/api/expenses').send({
      description: 'Hotel Dinner',
      amount: 900,
      paidBy: aman.id,
      date: '2026-12-28T10:00:00.000Z',
    })
  );
  assert.equal(exp1.status, 201);
  assert.equal(exp1.body.amount, 900);
  assert.equal(exp1.body.paidByName, 'Aman');

  const exp2 = (
    await request(app).post('/api/expenses').send({
      description: 'Cab Ride',
      amount: 300,
      paidBy: riya.id,
    })
  );
  assert.equal(exp2.status, 201);

  // GET /api/expenses -> 200
  const getRes = await request(app).get('/api/expenses');
  assert.equal(getRes.status, 200);
  assert.equal(getRes.body.length, 2);

  // PUT /api/expenses/:id -> 200, plus 404 & 400
  const putRes = await request(app)
    .put(`/api/expenses/${exp2.body.id}`)
    .send({
      description: 'Airport Cab',
      amount: 350,
      paidBy: karan.id,
    });
  assert.equal(putRes.status, 200);
  assert.equal(putRes.body.description, 'Airport Cab');
  assert.equal(putRes.body.amount, 350);
  assert.equal(putRes.body.paidByName, 'Karan');

  const putNotFound = await request(app)
    .put(`/api/expenses/${new mongoose.Types.ObjectId().toString()}`)
    .send({ amount: 100 });
  assert.equal(putNotFound.status, 404);

  const putBadAmount = await request(app)
    .put(`/api/expenses/${exp2.body.id}`)
    .send({ amount: 0 });
  assert.equal(putBadAmount.status, 400);

  // DELETE /api/expenses/:id -> 200, plus 404
  const delExpRes = await request(app).delete(`/api/expenses/${exp2.body.id}`);
  assert.equal(delExpRes.status, 200);

  const delMissingExp = await request(app).delete(`/api/expenses/${exp2.body.id}`);
  assert.equal(delMissingExp.status, 404);

  // DELETE /api/people/:id cascades and deletes Aman's ₹900 expense
  const delAmanRes = await request(app).delete(`/api/people/${aman.id}`);
  assert.equal(delAmanRes.status, 200);
  assert.equal(delAmanRes.body.deletedExpensesCount, 1);

  const finalExpenses = await request(app).get('/api/expenses');
  assert.equal(finalExpenses.status, 200);
  assert.equal(finalExpenses.body.length, 0);
});
