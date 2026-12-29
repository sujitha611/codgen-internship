import express from 'express';
import Group from '../models/Group.js';
import Expense from '../models/Expense.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  isValidObjectId,
  normalizeText,
  validateGroupMembers,
} from '../utils/validators.js';

const router = express.Router();

router.use(authMiddleware);

// GET /api/groups
router.get('/', async (req, res, next) => {
  try {
    const groups = await Group.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    return res.json(groups);
  } catch (error) {
    return next(error);
  }
});

// POST /api/groups
router.post('/', async (req, res, next) => {
  try {
    const name = normalizeText(req.body?.name);
    if (!name) {
      return res.status(400).json({ error: 'Group name is required.' });
    }
    if (name.length > 60) {
      return res
        .status(400)
        .json({ error: 'Group name must be 60 characters or fewer.' });
    }

    const membersResult = validateGroupMembers(req.body?.members);
    if (!membersResult.valid) {
      return res.status(400).json({ error: membersResult.error });
    }

    const group = await Group.create({
      name,
      owner: req.user._id,
      members: membersResult.members,
    });

    return res.status(201).json(group);
  } catch (error) {
    return next(error);
  }
});

// GET /api/groups/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid group ID.' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    return res.json(group);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/groups/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid group ID.' });
    }

    const group = await Group.findOne({ _id: id, owner: req.user._id });
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    const deletedExpenses = await Expense.deleteMany({
      group: group._id,
      owner: req.user._id,
    });
    await Group.findByIdAndDelete(group._id);

    return res.json({
      message: 'Group and associated expenses deleted.',
      deletedGroupId: id,
      deletedExpensesCount: deletedExpenses.deletedCount,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
