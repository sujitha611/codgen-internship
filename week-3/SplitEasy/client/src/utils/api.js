const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || '/api'
).replace(/\/$/, '');

const TOKEN_STORAGE_KEY = 'spliteasy_jwt_v3';

let unauthorizedListener = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedListener = handler;
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

export function clearStoredToken() {
  saveStoredToken('');
}

async function request(path, options = {}, { authRequired = true } = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (authRequired) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Unable to reach the SplitEasy backend API. Ensure the Express server is running.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (response.status === 401 && authRequired) {
    clearStoredToken();
    if (typeof unauthorizedListener === 'function') {
      unauthorizedListener(body?.error || 'Session expired. Please log in again.');
    }
  }

  if (!response.ok) {
    const message =
      body?.error ||
      (response.status >= 500
        ? `Backend server error (${response.status}). Ensure the Express server and MongoDB are running.`
        : `Request failed with status ${response.status}.`);
    throw new Error(message);
  }

  return body;
}

// Auth APIs
export function registerUser({ name, email, password }) {
  return request(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    },
    { authRequired: false }
  );
}

export function loginUser({ email, password }) {
  return request(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    { authRequired: false }
  );
}

export function fetchCurrentUser() {
  return request('/auth/me');
}

// Group APIs
export function fetchGroups() {
  return request('/groups');
}

export function createGroup({ name, members }) {
  return request('/groups', {
    method: 'POST',
    body: JSON.stringify({ name, members }),
  });
}

export function fetchGroupById(groupId) {
  return request(`/groups/${groupId}`);
}

export function deleteGroup(groupId) {
  return request(`/groups/${groupId}`, {
    method: 'DELETE',
  });
}

// Group Expense APIs
export function fetchGroupExpenses(groupId) {
  return request(`/groups/${groupId}/expenses`);
}

export function createGroupExpense(groupId, { description, amount, paidBy, date }) {
  return request(`/groups/${groupId}/expenses`, {
    method: 'POST',
    body: JSON.stringify({
      description,
      amount,
      paidBy,
      ...(date ? { date } : {}),
    }),
  });
}

export function updateGroupExpense(groupId, expenseId, payload) {
  return request(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteGroupExpense(groupId, expenseId) {
  return request(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'DELETE',
  });
}
