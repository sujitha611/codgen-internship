import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  isValidObjectId,
  normalizeText,
  parseDateValue,
  parsePositiveAmount,
  resolveMemberInGroup,
} from '../utils/validators.js';

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

async function resolveOwnedGroup(groupId, ownerId, res) {
  if (!isValidObjectId(groupId)) {
    res.status(400).json({ error: 'Invalid group ID.' });
    return null;
  }

  const group = await Group.findOne({ _id: groupId, owner: ownerId });
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return null;
  }

  return group;
}

// GET /api/groups/:groupId/expenses
router.get('/', async (req, res, next) => {
  try {
    const group = await resolveOwnedGroup(req.params.groupId, req.user._id, res);
    if (!group) return;

    const expenses = await Expense.find({
      group: group._id,
      owner: req.user._id,
    }).sort({ date: -1, createdAt: -1 });

    return res.json(expenses);
  } catch (error) {
    return next(error);
  }
});

// POST /api/groups/:groupId/expenses
router.post('/', async (req, res, next) => {
  try {
    const group = await resolveOwnedGroup(req.params.groupId, req.user._id, res);
    if (!group) return;

    const description = normalizeText(req.body?.description);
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

    const paidByResult = resolveMemberInGroup(req.body?.paidBy, group.members);
    if (!paidByResult.valid) {
      return res.status(400).json({ error: paidByResult.error });
    }

    const dateResult = parseDateValue(req.body?.date);
    if (!dateResult.valid) {
      return res.status(400).json({ error: dateResult.error });
    }

    const expense = await Expense.create({
      group: group._id,
      owner: req.user._id,
      description,
      amount: amountResult.value,
      paidBy: paidByResult.paidBy,
      ...(dateResult.value ? { date: dateResult.value } : {}),
    });

    return res.status(201).json(expense);
  } catch (error) {
    return next(error);
  }
});

// PUT /api/groups/:groupId/expenses/:expenseId
router.put('/:expenseId', async (req, res, next) => {
  try {
    const group = await resolveOwnedGroup(req.params.groupId, req.user._id, res);
    if (!group) return;

    const { expenseId } = req.params;
    if (!isValidObjectId(expenseId)) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const expense = await Expense.findOne({
      _id: expenseId,
      group: group._id,
      owner: req.user._id,
    });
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
      const normalized = normalizeText(description);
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
      const paidByResult = resolveMemberInGroup(paidBy, group.members);
      if (!paidByResult.valid) {
        return res.status(400).json({ error: paidByResult.error });
      }
      expense.paidBy = paidByResult.paidBy;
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
    return res.json(expense);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/groups/:groupId/expenses/:expenseId
router.delete('/:expenseId', async (req, res, next) => {
  try {
    const group = await resolveOwnedGroup(req.params.groupId, req.user._id, res);
    if (!group) return;

    const { expenseId } = req.params;
    if (!isValidObjectId(expenseId)) {
      return res.status(400).json({ error: 'Invalid expense ID.' });
    }

    const deleted = await Expense.findOneAndDelete({
      _id: expenseId,
      group: group._id,
      owner: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Expense not found.' });
    }

    return res.json({ message: 'Expense deleted.', id: expenseId });
  } catch (error) {
    return next(error);
  }
});

export default router;
