import mongoose from 'mongoose';

export function isValidObjectId(id) {
  return (
    typeof id === 'string' &&
    /^[a-f\d]{24}$/i.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
  );
}

export function normalizeText(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/\s+/g, ' ');
}

export function roundToTwo(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateGroupMembers(rawMembers) {
  if (!Array.isArray(rawMembers)) {
    return { valid: false, error: 'Members must be an array of 2 to 6 names.' };
  }

  const normalized = [];
  const seen = new Set();

  for (const raw of rawMembers) {
    const name = normalizeText(raw);
    if (!name) {
      return { valid: false, error: 'Member names cannot be empty.' };
    }
    if (name.length > 35) {
      return {
        valid: false,
        error: 'Each member name must be 35 characters or fewer.',
      };
    }
    const key = name.toLowerCase();
    if (seen.has(key)) {
      return {
        valid: false,
        error: `Duplicate member name "${name}" is not allowed.`,
      };
    }
    seen.add(key);
    normalized.push(name);
  }

  if (normalized.length < 2 || normalized.length > 6) {
    return {
      valid: false,
      error: 'A group must have between 2 and 6 members.',
    };
  }

  return { valid: true, members: normalized };
}

export function resolveMemberInGroup(rawPaidBy, groupMembers) {
  const normalized = normalizeText(rawPaidBy);
  if (!normalized) {
    return { valid: false, error: 'Please specify who paid.' };
  }
  const match = (groupMembers || []).find(
    (member) => member.toLowerCase() === normalized.toLowerCase()
  );
  if (!match) {
    return {
      valid: false,
      error: `"${normalized}" is not a member of this group.`,
    };
  }
  return { valid: true, paidBy: match };
}

export function parsePositiveAmount(raw) {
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

export function parseDateValue(rawDate) {
  if (rawDate === undefined || rawDate === null || rawDate === '') {
    return { valid: true, value: undefined };
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, error: 'Invalid expense date.' };
  }
  return { valid: true, value: parsed };
}
