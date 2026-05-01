const API_URL = import.meta.env.VITE_API_URL || getLocalApiUrl();

function getLocalApiUrl() {
  if (typeof window === 'undefined') {
    return 'http://localhost:5000/api';
  }

  return `${window.location.protocol}//${window.location.hostname}:5000/api`;
}

async function request(path, { method = 'GET', body, token } = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch (_error) {
    throw new Error(`Cannot reach the backend API at ${API_URL}. Make sure the API is running on port 5000.`);
  }

  if (response.status === 204) {
    return {};
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }

  return data;
}

export const api = {
  login: (body) => request('/auth/login', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  me: (token) => request('/auth/me', { token }),
  expenses: (token, params = {}) => {
    const search = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
    return request(`/expenses${search ? `?${search}` : ''}`, { token });
  },
  summary: (token) => request('/expenses/summary', { token }),
  createExpense: (token, body) => request('/expenses', { method: 'POST', token, body }),
  deleteExpense: (token, id) => request(`/expenses/${id}`, { method: 'DELETE', token }),
  users: (token) => request('/admin/users', { token }),
  updateRole: (token, id, role) => request(`/admin/users/${id}/role`, { method: 'PATCH', token, body: { role } }),
  adminOverview: (token) => request('/admin/overview', { token }),
  rates: (token, base = 'USD', symbols = 'INR,EUR,GBP') =>
    request(`/integrations/rates?base=${base}&symbols=${symbols}`, { token })
};
