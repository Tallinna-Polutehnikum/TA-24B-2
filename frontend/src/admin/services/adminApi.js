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

export function getAdminEmployee() {
  try {
    return JSON.parse(localStorage.getItem('bradar-admin-user') || 'null');
  } catch {
    return null;
  }
}

export function hasAdminPrivileges(employee = getAdminEmployee()) {
  return employee?.role === 'admin' || employee?.role === 'manager';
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

export function registerFirstAdmin(input) {
  return request('/admin/auth/setup', { method: 'POST', body: JSON.stringify(input) });
}

export function checkEmployeeInvitation(token) {
  return request('/admin/auth/invitation', { method: 'POST', body: JSON.stringify({ token }) });
}

export function registerEmployee(input) {
  return request('/admin/auth/register', { method: 'POST', body: JSON.stringify(input) });
}

export function loginAdmin(input) {
  return request('/admin/auth/login', { method: 'POST', body: JSON.stringify(input) });
}

export function getAdminProfile() {
  return request('/admin/auth/me');
}

export function getEmployees() {
  return request('/admin/employees');
}

export function createEmployeeInvitation(email) {
  return request('/admin/employees/invitations', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function disableEmployee(id) {
  return request(`/admin/employees/${id}/disable`, { method: 'PATCH' });
}

export function updateEmployeeRole(id, role) {
  return request(`/admin/employees/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
}

export function getPromoCodes() {
  return request('/admin/promocodes');
}

export function createPromoCode(promoCode) {
  return request('/admin/promocodes', { method: 'POST', body: JSON.stringify(promoCode) });
}

export function updatePromoCode(id, changes) {
  return request(`/admin/promocodes/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
}

export function deactivatePromoCode(id) {
  return request(`/admin/promocodes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ active: false }),
  });
}

export function deletePromoCode(id) {
  return request(`/admin/promocodes/${id}`, { method: 'DELETE' });
}

export function lookupAdminTicket(code) {
  return request('/admin/tickets/lookup', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function getAdminVouchers(search = '') {
  const query = new URLSearchParams();
  if (search.trim()) query.set('search', search.trim());
  const suffix = query.size ? `?${query.toString()}` : '';
  return request(`/admin/vouchers${suffix}`);
}

export function lookupAdminVoucher(code) {
  return request('/admin/vouchers/lookup', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function validateAdminVoucher(code) {
  return request('/admin/vouchers/validate', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function deleteAdminVoucher(code) {
  return request(`/admin/vouchers/${encodeURIComponent(code)}`, { method: 'DELETE' });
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

export function clearObsoleteAdminTickets() {
  return request('/admin/tickets', { method: 'DELETE' });
}

export function getClubApplications(status = 'all') {
  const query = new URLSearchParams({ status });
  return request(`/club-applications/admin?${query.toString()}`);
}

export function clearRejectedClubApplications() {
  return request('/club-applications/admin/rejected', { method: 'DELETE' });
}

export function reviewClubApplication(id, decision, reason) {
  const input = { decision };
  if (reason !== undefined) input.reason = reason;
  return request(`/club-applications/admin/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}