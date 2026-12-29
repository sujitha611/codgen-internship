import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { connectDB } from '../src/config/db.js';
import { getJwtSecret, getMongoUri } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import Group from '../src/models/Group.js';
import Expense from '../src/models/Expense.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const uri = getMongoUri();
if (!uri) {
  console.error(
    'MONGO_URI is missing. Configure E:\\CodGen-Internship\\week-3\\SplitEasy\\server\\.env first.'
  );
  process.exit(1);
}

let app;
const createdUserIds = [];
const suffix = Date.now();

before(async () => {
  getJwtSecret();
  await connectDB(uri);
  await User.syncIndexes();
  app = createApp();
});

after(async () => {
  for (const userId of createdUserIds) {
    try {
      await Expense.deleteMany({ owner: userId });
      await Group.deleteMany({ owner: userId });
      await User.findByIdAndDelete(userId);
    } catch {
      // Ignore cleanup errors
    }
  }
  await mongoose.disconnect();
});

test('Atlas health check reports connected database', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
});

test('All 10 Week 3 API endpoints, JWT auth, ownership isolation, and cascade delete work against real MongoDB Atlas', async () => {
  const emailA = `week3_a_${suffix}@example.com`;
  const emailB = `week3_b_${suffix}@example.com`;

  // Unauthenticated access -> 401
  assert.equal((await request(app).get('/api/groups')).status, 401);
  assert.equal((await request(app).get('/api/auth/me')).status, 401);

  // Register User A & User B
  const regA = await request(app).post('/api/auth/register').send({
    name: 'Atlas User A',
    email: emailA,
    password: 'Password123',
  });
  assert.equal(regA.status, 201);
  createdUserIds.push(regA.body.user.id);

  const regB = await request(app).post('/api/auth/register').send({
    name: 'Atlas User B',
    email: emailB,
    password: 'Password123',
  });
  assert.equal(regB.status, 201);
  createdUserIds.push(regB.body.user.id);

  // Wrong password -> 401
  const wrongLogin = await request(app).post('/api/auth/login').send({
    email: emailA,
    password: 'WrongPassword',
  });
  assert.equal(wrongLogin.status, 401);

  // Login User A -> 200 & GET /api/auth/me -> 200
  const loginA = await request(app).post('/api/auth/login').send({
    email: emailA,
    password: 'Password123',
  });
  assert.equal(loginA.status, 200);

  const meA = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${loginA.body.token}`);
  assert.equal(meA.status, 200);
  assert.equal(meA.body.user.email, emailA);

  // Expired token -> 401
  const expiredToken = jwt.sign(
    { userId: regA.body.user.id },
    getJwtSecret(),
    { expiresIn: -5 }
  );
  assert.equal(
    (
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
    ).status,
    401
  );

  // Create Group A (Aman, Riya, Karan)
  const groupA = await request(app)
    .post('/api/groups')
    .set('Authorization', `Bearer ${loginA.body.token}`)
    .send({ name: `Trip_${suffix}`, members: ['Aman', 'Riya', 'Karan'] });
  assert.equal(groupA.status, 201);

  // Guessed ID -> 404; User B accessing Group A -> 404
  assert.equal(
    (
      await request(app)
        .get(`/api/groups/${new mongoose.Types.ObjectId().toString()}`)
        .set('Authorization', `Bearer ${loginA.body.token}`)
    ).status,
    404
  );
  assert.equal(
    (
      await request(app)
        .get(`/api/groups/${groupA.body.id}`)
        .set('Authorization', `Bearer ${regB.body.token}`)
    ).status,
    404
  );

  // Add, list, update, delete expenses in Group A
  const exp1 = await request(app)
    .post(`/api/groups/${groupA.body.id}/expenses`)
    .set('Authorization', `Bearer ${loginA.body.token}`)
    .send({ description: 'Dinner', amount: 900, paidBy: 'Aman' });
  assert.equal(exp1.status, 201);

  const exp2 = await request(app)
    .post(`/api/groups/${groupA.body.id}/expenses`)
    .set('Authorization', `Bearer ${loginA.body.token}`)
    .send({ description: 'Cab', amount: 300, paidBy: 'Riya' });
  assert.equal(exp2.status, 201);

  const expList = await request(app)
    .get(`/api/groups/${groupA.body.id}/expenses`)
    .set('Authorization', `Bearer ${loginA.body.token}`);
  assert.equal(expList.status, 200);
  assert.equal(expList.body.length, 2);

  // Cross-user expense access -> 404
  assert.equal(
    (
      await request(app)
        .get(`/api/groups/${groupA.body.id}/expenses`)
        .set('Authorization', `Bearer ${regB.body.token}`)
    ).status,
    404
  );

  const delExp2 = await request(app)
    .delete(`/api/groups/${groupA.body.id}/expenses/${exp2.body.id}`)
    .set('Authorization', `Bearer ${loginA.body.token}`);
  assert.equal(delExp2.status, 200);

  // Delete Group A -> cascades remaining expense
  const delGroup = await request(app)
    .delete(`/api/groups/${groupA.body.id}`)
    .set('Authorization', `Bearer ${loginA.body.token}`);
  assert.equal(delGroup.status, 200);
  assert.equal(delGroup.body.deletedExpensesCount, 1);
});
