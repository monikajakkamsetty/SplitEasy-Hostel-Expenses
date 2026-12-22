const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function buildUrl(path) {
  return `${BASE_URL}${path}`;
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(buildUrl(path), {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    const err = new Error(
      'Unable to reach the SplitEasy server. Check that the backend server is running.'
    );
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const err = new Error(
      data?.error || `Request failed with status ${response.status}`
    );
    err.status = response.status;
    throw err;
  }

  return data;
}

export function fetchPeople() {
  return apiRequest('/api/people');
}

export function createPerson(name) {
  return apiRequest('/api/people', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function deletePerson(id) {
  return apiRequest(`/api/people/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchExpenses() {
  return apiRequest('/api/expenses');
}

export function createExpense(payload) {
  return apiRequest('/api/expenses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateExpense(id, payload) {
  return apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteExpense(id) {
  return apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
