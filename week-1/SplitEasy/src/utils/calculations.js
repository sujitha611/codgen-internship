export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 6;

const EPSILON = 0.005;

/**
 * Round a number to 2 decimal places safely.
 */
export function roundToTwo(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Format a numeric amount in Indian Rupees (e.g., ₹1,200 or ₹33.33).
 */
export function formatINR(value) {
  const rounded = roundToTwo(Math.abs(value));
  const safeValue = rounded < EPSILON ? 0 : rounded;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safeValue);
  return `₹${formatted}`;
}

/**
 * Format a signed balance in Indian Rupees (e.g., +₹500, -₹100, ₹0).
 */
export function formatSignedINR(balance) {
  const rounded = roundToTwo(balance);
  if (Math.abs(rounded) < EPSILON) {
    return '₹0';
  }
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${formatINR(rounded)}`;
}

/**
 * Generate a unique ID with a safe fallback if crypto.randomUUID is unavailable.
 */
export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Validate a member name against emptiness, length, duplicates, and group size limit.
 */
export function validateMemberName(rawName, existingMembers) {
  if (existingMembers.length >= MAX_MEMBERS) {
    return {
      valid: false,
      error: `Group limit reached. You can have at most ${MAX_MEMBERS} members.`,
      normalizedName: '',
    };
  }

  const normalizedName = typeof rawName === 'string' ? rawName.trim().replace(/\s+/g, ' ') : '';

  if (!normalizedName) {
    return {
      valid: false,
      error: 'Please enter a member name.',
      normalizedName: '',
    };
  }

  if (normalizedName.length > 35) {
    return {
      valid: false,
      error: 'Member name must be 35 characters or fewer.',
      normalizedName,
    };
  }

  const isDuplicate = existingMembers.some(
    (member) => member.name.trim().toLowerCase() === normalizedName.toLowerCase()
  );

  if (isDuplicate) {
    return {
      valid: false,
      error: `"${normalizedName}" is already in the group.`,
      normalizedName,
    };
  }

  return {
    valid: true,
    error: '',
    normalizedName,
  };
}

/**
 * Validate an expense entry before adding it.
 */
export function validateExpenseInput({ description, amount, paidBy, members }) {
  const errors = {};

  if (members.length < MIN_MEMBERS) {
    errors.general = `Add at least ${MIN_MEMBERS} members before recording expenses.`;
  }

  const normalizedDescription =
    typeof description === 'string' ? description.trim().replace(/\s+/g, ' ') : '';

  if (!normalizedDescription) {
    errors.description = 'Please enter an expense description.';
  } else if (normalizedDescription.length > 80) {
    errors.description = 'Description must be 80 characters or fewer.';
  }

  const numericAmount = typeof amount === 'number' ? amount : Number(String(amount).trim());
  if (String(amount).trim() === '' || Number.isNaN(numericAmount) || !Number.isFinite(numericAmount)) {
    errors.amount = 'Please enter a valid numeric amount.';
  } else if (numericAmount <= 0) {
    errors.amount = 'Amount must be greater than ₹0.';
  } else if (numericAmount > 10000000) {
    errors.amount = 'Amount cannot exceed ₹1,00,00,000.';
  }

  const payerExists = members.some((member) => member.id === paidBy);
  if (!paidBy || !payerExists) {
    errors.paidBy = 'Please select who paid for this expense.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedDescription,
    parsedAmount: roundToTwo(numericAmount),
  };
}

/**
 * Compute group totals, per-member paid & balance, receivers/payers, and settlement transfers.
 */
export function calculateGroupSummary(members, expenses) {
  const safeMembers = Array.isArray(members) ? members : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];

  const paidMap = new Map();
  for (const member of safeMembers) {
    paidMap.set(member.id, 0);
  }

  let totalRaw = 0;
  for (const expense of safeExpenses) {
    const amount = Number(expense.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    totalRaw += amount;
    if (paidMap.has(expense.paidBy)) {
      paidMap.set(expense.paidBy, paidMap.get(expense.paidBy) + amount);
    }
  }

  const totalExpenses = roundToTwo(totalRaw);
  const memberCount = safeMembers.length;
  const rawEqualShare = memberCount > 0 ? totalRaw / memberCount : 0;
  const equalShare = roundToTwo(rawEqualShare);

  const memberSummaries = safeMembers.map((member) => {
    const paid = roundToTwo(paidMap.get(member.id) || 0);
    const balance = roundToTwo(paid - rawEqualShare);
    const normalizedBalance = Math.abs(balance) < EPSILON ? 0 : balance;

    let status = 'settled';
    if (normalizedBalance > EPSILON) {
      status = 'receive';
    } else if (normalizedBalance < -EPSILON) {
      status = 'pay';
    }

    return {
      id: member.id,
      name: member.name,
      paid,
      equalShare,
      balance: normalizedBalance,
      status,
    };
  });

  const receivers = memberSummaries.filter((m) => m.status === 'receive');
  const payers = memberSummaries.filter((m) => m.status === 'pay');

  // Greedy settlement matching: pair largest debtor with largest creditor.
  const creditors = receivers
    .map((m) => ({ id: m.id, name: m.name, amount: m.balance }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = payers
    .map((m) => ({ id: m.id, name: m.name, amount: Math.abs(m.balance) }))
    .sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = roundToTwo(Math.min(debtor.amount, creditor.amount));

    if (transfer >= 0.01) {
      settlements.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount: transfer,
      });
    }

    debtor.amount = roundToTwo(debtor.amount - transfer);
    creditor.amount = roundToTwo(creditor.amount - transfer);

    if (debtor.amount < 0.01) i += 1;
    if (creditor.amount < 0.01) j += 1;
  }

  return {
    totalExpenses,
    equalShare,
    memberSummaries,
    receivers,
    payers,
    settlements,
  };
}
