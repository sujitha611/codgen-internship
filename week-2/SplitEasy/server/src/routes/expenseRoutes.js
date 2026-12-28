import express from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Person from '../models/Person.js';

const router = express.Router();

function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id) && mongoose.Types.ObjectId.isValid(id);
}

function roundToTwo(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeDescription(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ');
}

function parsePositiveAmount(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { valid: false, error: 'Expense amount is required.' };
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return { valid: false, error: 'Expense amount must be a valid number.' };
  }
  if (num <= 0) {
    return { valid: false, error: 'Amount must be greater than 0.' };
  }
  if (num > 10000000) {
    return { valid: false, error: 'Amount cannot exceed ₹1,00,00,000.' };
  }
  return { valid: true, value: roundToTwo(num) };
}

function parseDateValue(rawDate) {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    return { valid: true, value: undefined };
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, error: 'Invalid expense date.' };
  }
  return { valid: true, value: parsed };
}

// GET /api/expenses
router.get('/', async (_req, res, next) => {
  try {
    const expenses = await Expense.find()
      .populate('paidBy', 'name')
      .sort({ date: -1, createdAt: -1 });
    res.json(expenses);
  } catch (error) {
    next(error);
  }
});

// POST /api/expenses
router.post('/', async (req, res, next) => {
  try {
    const description = normalizeDescription(req.body?.description);
    if (!description) {
      return res.status(400).json({ error: 'Expense description is required.' });
    }
    if (description.length > 80) {
      return res
        .status(400)
        .json({ error: 'Description must be 80 characters or fewer.' });
    }

    const amountResult = parsePositiveAmount(req.body?.amount);
    if (!amountResult.valid) {
      return res.status(400).json({ error: amountResult.error });
    }

    const paidBy = req.body?.paidBy;
    if (!isValidObjectId(paidBy)) {
      return res.status(400).json({ error: 'Valid paidBy person ID is required.' });
    }

    const person = await Person.findById(paidBy);
    if (!person) {
      return res.status(400).json({ error: 'Unknown person for paidBy.' });
    }

    const dateResult = parseDateValue(req.body?.date);
    if (!dateResult.valid) {
      return res.status(400).json({ error: dateResult.error });
    }

    const created = await Expense.create({
      description,
      amount: amountResult.value,
      paidBy,
      ...(dateResult.value ? { date: dateResult.value } : {}),
    });

    const populated = await created.populate('paidBy', 'name');
    return res.status(201).json(populated);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/expenses/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    const { description, amount, paidBy, date } = req.body || {};
    if (
      description === undefined &&
      amount === undefined &&
      paidBy === undefined &&
      date === undefined
    ) {
      return res.status(400).json({ error: 'No fields provided to update.' });
    }

    if (description !== undefined) {
      const normalized = normalizeDescription(description);
      if (!normalized) {
        return res.status(400).json({ error: 'Expense description is required.' });
      }
      if (normalized.length > 80) {
        return res
          .status(400)
          .json({ error: 'Description must be 80 characters or fewer.' });
      }
      expense.description = normalized;
    }

    if (amount !== undefined) {
      const amountResult = parsePositiveAmount(amount);
      if (!amountResult.valid) {
        return res.status(400).json({ error: amountResult.error });
      }
      expense.amount = amountResult.value;
    }

    if (paidBy !== undefined) {
      if (!isValidObjectId(paidBy)) {
        return res.status(400).json({ error: 'Valid paidBy person ID is required.' });
      }
      const person = await Person.findById(paidBy);
      if (!person) {
        return res.status(400).json({ error: 'Unknown person for paidBy.' });
      }
      expense.paidBy = paidBy;
    }

    if (date !== undefined) {
      const dateResult = parseDateValue(date);
      if (!dateResult.valid) {
        return res.status(400).json({ error: dateResult.error });
      }
      if (dateResult.value) {
        expense.date = dateResult.value;
      }
    }

    await expense.save();
    const populated = await expense.populate('paidBy', 'name');
    return res.json(populated);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/expenses/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const deleted = await Expense.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    return res.json({ message: 'Expense deleted.', id });
  } catch (error) {
    return next(error);
  }
});

export default router;
