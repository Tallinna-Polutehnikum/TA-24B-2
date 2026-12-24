const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:${import.meta.env.VITE_API_PORT || 3000}`;
const TOKEN_KEY = 'bradar-admin-token';

export class AdminApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAdminToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new AdminApiError(data?.message || 'The request could not be completed', response.status);
  }
  return data;
}

export function getAdminSetupStatus() {
  return request('/admin/auth/setup');
}

export function registerAdmin(input) {
  return request('/admin/auth/register', { method: 'POST', body: JSON.stringify(input) });
}

export function loginAdmin(input) {
  return request('/admin/auth/login', { method: 'POST', body: JSON.stringify(input) });
}

export function getAdminProfile() {
  return request('/admin/auth/me');
}

export function lookupAdminTicket(code) {
  return request('/admin/tickets/lookup', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function getAdminTickets(search = '') {
  const query = new URLSearchParams();
  if (search.trim()) query.set('search', search.trim());
  const suffix = query.size ? `?${query.toString()}` : '';
  return request(`/admin/tickets${suffix}`);
}

export function validateAdminTicket(code) {
  return request('/admin/tickets/validate', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function deleteAdminTicket(code) {
  return request(`/admin/tickets/${encodeURIComponent(code)}`, {
    method: 'DELETE',
  });
}

export function getClubApplications(status = 'all') {
  const query = new URLSearchParams({ status });
  return request(`/club-applications/admin?${query.toString()}`);
}

export function reviewClubApplication(id, decision) {
  return request(`/club-applications/admin/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ decision }),
  });
}