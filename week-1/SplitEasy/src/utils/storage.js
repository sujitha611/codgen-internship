const STORAGE_KEYS = {
  MEMBERS: 'spliteasy_members_v1',
  EXPENSES: 'spliteasy_expenses_v1',
};

/**
 * Safely read and parse a JSON array from localStorage.
 */
function readArrayFromStorage(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Load persisted group members and expenses.
 */
export function loadSplitEasyData() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { members: [], expenses: [] };
  }
  const members = readArrayFromStorage(STORAGE_KEYS.MEMBERS).filter(
    (item) => item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim()
  );

  const memberIds = new Set(members.map((m) => m.id));
  const expenses = readArrayFromStorage(STORAGE_KEYS.EXPENSES).filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.description === 'string' &&
      item.description.trim() &&
      typeof item.paidBy === 'string' &&
      memberIds.has(item.paidBy) &&
      Number.isFinite(Number(item.amount)) &&
      Number(item.amount) > 0
  );

  return { members, expenses };
}

/**
 * Save group members to localStorage.
 */
export function saveMembers(members) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Save expenses to localStorage.
 */
export function saveExpenses(expenses) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Clear all persisted SplitEasy data.
 */
export function clearSplitEasyData() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.MEMBERS);
    window.localStorage.removeItem(STORAGE_KEYS.EXPENSES);
  } catch {
    // Ignore storage errors gracefully
  }
}
