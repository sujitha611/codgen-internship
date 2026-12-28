import express from 'express';
import mongoose from 'mongoose';
import Person from '../models/Person.js';
import Expense from '../models/Expense.js';

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeName(rawName) {
  if (typeof rawName !== 'string') return '';
  return rawName.trim().replace(/\s+/g, ' ');
}

// GET /api/people
router.get('/', async (_req, res, next) => {
  try {
    const people = await Person.find().sort({ createdAt: 1 });
    res.json(people);
  } catch (error) {
    next(error);
  }
});

// POST /api/people
router.post('/', async (req, res, next) => {
  try {
    const normalized = normalizeName(req.body?.name);

    if (!normalized) {
      return res.status(400).json({ error: 'Person name is required.' });
    }

    if (normalized.length > 35) {
      return res
        .status(400)
        .json({ error: 'Person name must be 35 characters or fewer.' });
    }

    const existing = await Person.findOne({
      name: new RegExp(`^${escapeRegex(normalized)}$`, 'i'),
    });

    if (existing) {
      return res
        .status(400)
        .json({ error: `"${normalized}" is already in the group.` });
    }

    const person = await Person.create({ name: normalized });
    return res.status(201).json(person);
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ error: 'Person name already exists.' });
    }
    return next(error);
  }
});

function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id) && mongoose.Types.ObjectId.isValid(id);
}

// DELETE /api/people/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid person ID.' });
    }

    const person = await Person.findById(id);
    if (!person) {
      return res.status(404).json({ error: 'Person not found.' });
    }

    const deletedExpenses = await Expense.deleteMany({ paidBy: id });
    await Person.findByIdAndDelete(id);

    return res.json({
      message: 'Person and associated expenses deleted.',
      deletedPersonId: id,
      deletedExpensesCount: deletedExpenses.deletedCount,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
