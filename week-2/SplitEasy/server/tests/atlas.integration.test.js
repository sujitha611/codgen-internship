import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import request from 'supertest';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import Person from '../src/models/Person.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!uri) {
  console.error(
    'MONGO_URI (or MONGODB_URI) is missing. Configure E:\\CodGen-Internship\\week-2\\SplitEasy\\server\\.env first.'
  );
  process.exit(1);
}

let app;
const createdPersonIds = [];
const suffix = Date.now();

before(async () => {
  await connectDB(uri);
  await Person.syncIndexes();
  app = createApp();
});

after(async () => {
  // Clean up only the test records created by this run.
  for (const id of createdPersonIds) {
    try {
      await request(app).delete(`/api/people/${id}`);
    } catch {
      // Ignore cleanup errors
    }
  }
  await mongoose.disconnect();
});

test('Atlas live health check reports connected database', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
});

test('All 7 REST endpoints & validations work end-to-end against real MongoDB Atlas', async () => {
  const amanName = `Aman_${suffix}`;
  const riyaName = `Riya_${suffix}`;

  // 1. POST /api/people validation + create
  const emptyPerson = await request(app).post('/api/people').send({ name: '  ' });
  assert.equal(emptyPerson.status, 400);

  const amanRes = await request(app).post('/api/people').send({ name: amanName });
  assert.equal(amanRes.status, 201);
  createdPersonIds.push(amanRes.body.id);

  const riyaRes = await request(app).post('/api/people').send({ name: riyaName });
  assert.equal(riyaRes.status, 201);
  createdPersonIds.push(riyaRes.body.id);

  const dupRes = await request(app)
    .post('/api/people')
    .send({ name: amanName.toLowerCase() });
  assert.equal(dupRes.status, 400);

  // 2. GET /api/people
  const peopleRes = await request(app).get('/api/people');
  assert.equal(peopleRes.status, 200);
  assert.ok(peopleRes.body.some((p) => p.id === amanRes.body.id));
  assert.ok(peopleRes.body.some((p) => p.id === riyaRes.body.id));

  // 3. POST /api/expenses validation + create
  const missingDesc = await request(app).post('/api/expenses').send({
    description: '',
    amount: 100,
    paidBy: amanRes.body.id,
  });
  assert.equal(missingDesc.status, 400);

  const zeroAmt = await request(app).post('/api/expenses').send({
    description: 'Tea',
    amount: 0,
    paidBy: amanRes.body.id,
  });
  assert.equal(zeroAmt.status, 400);

  const unknownPerson = await request(app).post('/api/expenses').send({
    description: 'Tea',
    amount: 100,
    paidBy: new mongoose.Types.ObjectId().toString(),
  });
  assert.equal(unknownPerson.status, 400);

  const exp1 = await request(app).post('/api/expenses').send({
    description: `Dinner_${suffix}`,
    amount: 900,
    paidBy: amanRes.body.id,
  });
  assert.equal(exp1.status, 201);
  assert.equal(exp1.body.paidByName, amanName);

  const exp2 = await request(app).post('/api/expenses').send({
    description: `Cab_${suffix}`,
    amount: 300,
    paidBy: riyaRes.body.id,
  });
  assert.equal(exp2.status, 201);

  // 4. GET /api/expenses
  const expList = await request(app).get('/api/expenses');
  assert.equal(expList.status, 200);
  assert.ok(expList.body.some((e) => e.id === exp1.body.id));
  assert.ok(expList.body.some((e) => e.id === exp2.body.id));

  // 5. PUT /api/expenses/:id
  const expUpdate = await request(app)
    .put(`/api/expenses/${exp2.body.id}`)
    .send({ description: `Airport_Cab_${suffix}`, amount: 350 });
  assert.equal(expUpdate.status, 200);
  assert.equal(expUpdate.body.amount, 350);

  const expUpdateMissing = await request(app)
    .put(`/api/expenses/${new mongoose.Types.ObjectId().toString()}`)
    .send({ amount: 50 });
  assert.equal(expUpdateMissing.status, 404);

  // 6. DELETE /api/expenses/:id
  const expDelete = await request(app).delete(`/api/expenses/${exp2.body.id}`);
  assert.equal(expDelete.status, 200);

  const expDeleteMissing = await request(app).delete(
    `/api/expenses/${exp2.body.id}`
  );
  assert.equal(expDeleteMissing.status, 404);

  // 7. DELETE /api/people/:id (must cascade-delete exp1)
  const personDelete = await request(app).delete(
    `/api/people/${amanRes.body.id}`
  );
  assert.equal(personDelete.status, 200);
  assert.equal(personDelete.body.deletedExpensesCount, 1);

  const afterCascade = await request(app).get('/api/expenses');
  assert.equal(afterCascade.status, 200);
  assert.equal(
    afterCascade.body.some((e) => e.id === exp1.body.id),
    false
  );
});
