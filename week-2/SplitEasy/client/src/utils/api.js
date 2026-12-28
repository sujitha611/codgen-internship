const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api'
).replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  let response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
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

export function fetchPeople() {
  return request('/people');
}

export function createPerson(name) {
  return request('/people', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function deletePerson(id) {
  return request(`/people/${id}`, {
    method: 'DELETE',
  });
}

export function fetchExpenses() {
  return request('/expenses');
}

export function createExpense({ description, amount, paidBy, date }) {
  return request('/expenses', {
    method: 'POST',
    body: JSON.stringify({
      description,
      amount,
      paidBy,
      ...(date ? { date } : {}),
    }),
  });
}

export function updateExpense(id, payload) {
  return request(`/expenses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteExpense(id) {
  return request(`/expenses/${id}`, {
    method: 'DELETE',
  });
}
