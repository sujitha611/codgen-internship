import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Group from '../src/models/Group.js';
import Expense from '../src/models/Expense.js';

process.env.JWT_SECRET = 'test-jwt-secret-for-unit-suite';
process.env.JWT_EXPIRES_IN = '1h';

const userStore = new Map();
const groupStore = new Map();
const expenseStore = new Map();

function makeUserDoc(rec) {
  return {
    _id: rec._id,
    id: rec._id.toString(),
    name: rec.name,
    email: rec.email,
    password: rec.password,
    createdAt: rec.createdAt,
    toJSON() {
      return {
        _id: rec._id.toString(),
        id: rec._id.toString(),
        name: rec.name,
        email: rec.email,
        createdAt: rec.createdAt,
      };
    },
  };
}

function makeGroupDoc(rec) {
  return {
    _id: rec._id,
    id: rec._id.toString(),
    name: rec.name,
    owner: rec.owner,
    members: rec.members,
    createdAt: rec.createdAt,
    toJSON() {
      return {
        _id: rec._id.toString(),
        id: rec._id.toString(),
        name: rec.name,
        owner: String(rec.owner),
        members: [...rec.members],
        createdAt: rec.createdAt,
      };
    },
  };
}

function makeExpenseDoc(rec) {
  const doc = {
    _id: rec._id,
    id: rec._id.toString(),
    group: rec.group,
    owner: rec.owner,
    description: rec.description,
    amount: rec.amount,
    paidBy: rec.paidBy,
    date: rec.date,
    createdAt: rec.createdAt,
    async save() {
      rec.description = doc.description;
      rec.amount = doc.amount;
      rec.paidBy = doc.paidBy;
      rec.date = doc.date;
      expenseStore.set(rec._id.toString(), rec);
      return doc;
    },
    toJSON() {
      return {
        _id: rec._id.toString(),
        id: rec._id.toString(),
        group: String(doc.group),
        owner: String(doc.owner),
        description: doc.description,
        amount: doc.amount,
        paidBy: doc.paidBy,
        date: doc.date,
        createdAt: rec.createdAt,
      };
    },
  };
  return doc;
}

User.findOne = (query) => {
  let matched = null;
  for (const rec of userStore.values()) {
    if (query?.email && rec.email === query.email) {
      matched = makeUserDoc(rec);
      break;
    }
  }
  const chain = {
    select() {
      return Promise.resolve(matched);
    },
    then(resolve, reject) {
      return Promise.resolve(matched).then(resolve, reject);
    },
  };
  return chain;
};

User.findById = async (id) => {
  const rec = userStore.get(String(id));
  return rec ? makeUserDoc(rec) : null;
};

User.create = async ({ name, email, password }) => {
  const _id = new mongoose.Types.ObjectId();
  const rec = { _id, name, email, password, createdAt: new Date() };
  userStore.set(_id.toString(), rec);
  return makeUserDoc(rec);
};

Group.find = (query = {}) => ({
  sort() {
    const items = Array.from(groupStore.values())
      .filter((g) => !query.owner || String(g.owner) === String(query.owner))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(makeGroupDoc);
    return Promise.resolve(items);
  },
});

Group.findOne = async (query = {}) => {
  for (const rec of groupStore.values()) {
    const idOk = !query._id || String(rec._id) === String(query._id);
    const ownerOk = !query.owner || String(rec.owner) === String(query.owner);
    if (idOk && ownerOk) return makeGroupDoc(rec);
  }
  return null;
};

Group.create = async ({ name, owner, members }) => {
  const _id = new mongoose.Types.ObjectId();
  const rec = { _id, name, owner: String(owner), members, createdAt: new Date() };
  groupStore.set(_id.toString(), rec);
  return makeGroupDoc(rec);
};

Group.findByIdAndDelete = async (id) => {
  const key = String(id);
  const existing = groupStore.get(key);
  if (!existing) return null;
  groupStore.delete(key);
  return makeGroupDoc(existing);
};

Expense.find = (query = {}) => ({
  sort() {
    const items = Array.from(expenseStore.values())
      .filter((e) => {
        const groupOk = !query.group || String(e.group) === String(query.group);
        const ownerOk = !query.owner || String(e.owner) === String(query.owner);
        return groupOk && ownerOk;
      })
      .sort((a, b) => b.date - a.date || b.createdAt - a.createdAt)
      .map(makeExpenseDoc);
    return Promise.resolve(items);
  },
});

Expense.findOne = async (query = {}) => {
  for (const rec of expenseStore.values()) {
    const idOk = !query._id || String(rec._id) === String(query._id);
    const groupOk = !query.group || String(rec.group) === String(query.group);
    const ownerOk = !query.owner || String(rec.owner) === String(query.owner);
    if (idOk && groupOk && ownerOk) return makeExpenseDoc(rec);
  }
  return null;
};

Expense.create = async ({ group, owner, description, amount, paidBy, date }) => {
  const _id = new mongoose.Types.ObjectId();
  const now = new Date();
  const rec = {
    _id,
    group: String(group),
    owner: String(owner),
    description,
    amount,
    paidBy,
    date: date || now,
    createdAt: now,
  };
  expenseStore.set(_id.toString(), rec);
  return makeExpenseDoc(rec);
};

Expense.findOneAndDelete = async (query = {}) => {
  for (const [key, rec] of expenseStore.entries()) {
    const idOk = !query._id || String(rec._id) === String(query._id);
    const groupOk = !query.group || String(rec.group) === String(query.group);
    const ownerOk = !query.owner || String(rec.owner) === String(query.owner);
    if (idOk && groupOk && ownerOk) {
      expenseStore.delete(key);
      return makeExpenseDoc(rec);
    }
  }
  return null;
};

Expense.deleteMany = async (query = {}) => {
  let deletedCount = 0;
  for (const [key, rec] of expenseStore.entries()) {
    const groupOk = !query.group || String(rec.group) === String(query.group);
    const ownerOk = !query.owner || String(rec.owner) === String(query.owner);
    if (groupOk && ownerOk) {
      expenseStore.delete(key);
      deletedCount += 1;
    }
  }
  return { deletedCount };
};

const app = createApp();

beforeEach(() => {
  userStore.clear();
  groupStore.clear();
  expenseStore.clear();
});

test('Auth: register, hashed password, duplicate email, login, wrong password, /me, missing/invalid/expired JWT', async () => {
  // Protected routes without token -> 401
  const meNoToken = await request(app).get('/api/auth/me');
  assert.equal(meNoToken.status, 401);

  const groupsNoToken = await request(app).get('/api/groups');
  assert.equal(groupsNoToken.status, 401);

  // Register user
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Aman',
    email: 'Aman@Example.com',
    password: 'Password123',
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.token);
  assert.equal(regRes.body.user.email, 'aman@example.com');
  assert.equal(regRes.body.user.password, undefined);

  // Verify stored password is bcrypt-hashed (not plaintext)
  const stored = userStore.get(regRes.body.user.id);
  assert.notEqual(stored.password, 'Password123');
  assert.ok(await bcrypt.compare('Password123', stored.password));

  // Duplicate email -> 400
  const dupReg = await request(app).post('/api/auth/register').send({
    name: 'Aman 2',
    email: 'aman@example.com',
    password: 'Password123',
  });
  assert.equal(dupReg.status, 400);

  // Wrong password -> 401
  const wrongPass = await request(app).post('/api/auth/login').send({
    email: 'aman@example.com',
    password: 'WrongPassword',
  });
  assert.equal(wrongPass.status, 401);

  // Valid login -> 200
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'AMAN@example.com',
    password: 'Password123',
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);

  // GET /api/auth/me -> 200
  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${loginRes.body.token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'aman@example.com');

  // Invalid token -> 401
  const badToken = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid.jwt.token');
  assert.equal(badToken.status, 401);

  // Expired token -> 401
  const expiredToken = jwt.sign(
    { userId: regRes.body.user.id },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );
  const expiredRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${expiredToken}`);
  assert.equal(expiredRes.status, 401);
});

test('Groups & Expenses: all 10 routes, ownership isolation across 2 users, 404 guessed IDs, validations, cascade delete', async () => {
  const userA = (
    await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123',
    })
  ).body;

  const userB = (
    await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123',
    })
  ).body;

  // Group validation (<2 members, >6 members, duplicate member) -> 400
  const tooFew = await request(app)
    .post('/api/groups')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ name: 'Solo', members: ['Aman'] });
  assert.equal(tooFew.status, 400);

  const dupMembers = await request(app)
    .post('/api/groups')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ name: 'Dupes', members: ['Aman', 'aman'] });
  assert.equal(dupMembers.status, 400);

  const tooMany = await request(app)
    .post('/api/groups')
    .set('Authorization', `Bearer ${userA.token}`)
    .send({
      name: 'Big Group',
      members: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    });
  assert.equal(tooMany.status, 400);

  // User A creates Group A; User B creates Group B
  const groupA = (
    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ name: 'Goa Trip', members: ['Aman', 'Riya', 'Karan'] })
  ).body;
  assert.ok(groupA.id);

  const groupB = (
    await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ name: 'Office Lunch', members: ['Dev', 'Sara'] })
  ).body;
  assert.ok(groupB.id);

  // GET /api/groups isolates by owner
  const listA = await request(app)
    .get('/api/groups')
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(listA.status, 200);
  assert.equal(listA.body.length, 1);
  assert.equal(listA.body[0].name, 'Goa Trip');

  // Guessed nonexistent ObjectId -> 404
  const guessedId = new mongoose.Types.ObjectId().toString();
  const guessedRes = await request(app)
    .get(`/api/groups/${guessedId}`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(guessedRes.status, 404);

  // User B cannot access User A's group -> 404
  const crossGet = await request(app)
    .get(`/api/groups/${groupA.id}`)
    .set('Authorization', `Bearer ${userB.token}`);
  assert.equal(crossGet.status, 404);

  // Add expenses to Group A (Aman 900, Riya 300)
  const badPaidBy = await request(app)
    .post(`/api/groups/${groupA.id}/expenses`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ description: 'Dinner', amount: 900, paidBy: 'Stranger' });
  assert.equal(badPaidBy.status, 400);

  const exp1 = await request(app)
    .post(`/api/groups/${groupA.id}/expenses`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ description: 'Dinner', amount: 900, paidBy: 'Aman' });
  assert.equal(exp1.status, 201);

  const exp2 = await request(app)
    .post(`/api/groups/${groupA.id}/expenses`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ description: 'Cab', amount: 300, paidBy: 'Riya' });
  assert.equal(exp2.status, 201);

  // User B cannot list, create, update, or delete expenses in User A's group -> 404
  assert.equal(
    (
      await request(app)
        .get(`/api/groups/${groupA.id}/expenses`)
        .set('Authorization', `Bearer ${userB.token}`)
    ).status,
    404
  );
  assert.equal(
    (
      await request(app)
        .post(`/api/groups/${groupA.id}/expenses`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ description: 'Hack', amount: 100, paidBy: 'Aman' })
    ).status,
    404
  );
  assert.equal(
    (
      await request(app)
        .put(`/api/groups/${groupA.id}/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ amount: 10 })
    ).status,
    404
  );
  assert.equal(
    (
      await request(app)
        .delete(`/api/groups/${groupA.id}/expenses/${exp1.body.id}`)
        .set('Authorization', `Bearer ${userB.token}`)
    ).status,
    404
  );

  // User A reads, updates, deletes expense in Group A
  const groupAExpenses = await request(app)
    .get(`/api/groups/${groupA.id}/expenses`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(groupAExpenses.status, 200);
  assert.equal(groupAExpenses.body.length, 2);

  const editExp2 = await request(app)
    .put(`/api/groups/${groupA.id}/expenses/${exp2.body.id}`)
    .set('Authorization', `Bearer ${userA.token}`)
    .send({ description: 'Airport Cab', amount: 350, paidBy: 'Karan' });
  assert.equal(editExp2.status, 200);
  assert.equal(editExp2.body.paidBy, 'Karan');

  const delExp2 = await request(app)
    .delete(`/api/groups/${groupA.id}/expenses/${exp2.body.id}`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(delExp2.status, 200);

  // User B cannot delete User A's group -> 404
  const crossDelGroup = await request(app)
    .delete(`/api/groups/${groupA.id}`)
    .set('Authorization', `Bearer ${userB.token}`);
  assert.equal(crossDelGroup.status, 404);

  // User A deletes Group A -> cascade deletes remaining expense (exp1)
  const delGroupA = await request(app)
    .delete(`/api/groups/${groupA.id}`)
    .set('Authorization', `Bearer ${userA.token}`);
  assert.equal(delGroupA.status, 200);
  assert.equal(delGroupA.body.deletedExpensesCount, 1);
  assert.equal(expenseStore.size, 0);

  // Old Week 2 /api/people endpoint must not exist
  const oldPeople = await request(app).get('/api/people');
  assert.equal(oldPeople.status, 404);
});
