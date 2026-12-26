const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:${import.meta.env.VITE_API_PORT || 3000}`;
const TICKET_BASE_URL = import.meta.env.VITE_TICKET_BASE_URL || window.location.origin;

function adminHeaders(headers = {}) {
  const token = localStorage.getItem('bradar-admin-token');
  return { ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export function getTicketUrl(code) {
  return new URL(`/ticket/${code}`, TICKET_BASE_URL).toString();
}

export function getAssetUrl(path) {
  return path?.startsWith('/uploads/') ? `${API_URL}${path}` : path;
}

export async function submitClubApplication(application) {
  const response = await fetch(`${API_URL}/club-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(application),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not submit the Bradar Club application');
  }
  return response.json();
}

export async function getMovies() {
  const response = await fetch(`${API_URL}/movies`);
  if (!response.ok) throw new Error('Could not load movies');
  return response.json();
}

export async function getMovie(movieId) {
  const response = await fetch(`${API_URL}/movies/${movieId}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load movie');
  return response.json();
}

export async function getMovieScreenings(movieId) {
  const response = await fetch(`${API_URL}/movies/${movieId}/screenings`);
  if (!response.ok) throw new Error('Could not load screenings');
  return response.json();
}

export async function getCinemas() {
  const response = await fetch(`${API_URL}/movies/cinemas`);
  if (!response.ok) throw new Error('Could not load cinemas');
  return response.json();
}

export async function updateMovie(id, changes) {
  const response = await fetch(`${API_URL}/movies/${id}`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(changes),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not save movie changes');
  }
  return response.json();
}

export async function createMovie(movie) {
  const response = await fetch(`${API_URL}/movies/manual`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(movie),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not create movie');
  }
  return response.json();
}

export async function deleteMovie(id) {
  const response = await fetch(`${API_URL}/movies/${id}`, { method: 'DELETE', headers: adminHeaders() });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not delete movie');
  }
  return response.json();
}

export async function uploadMoviePoster(file) {
  const formData = new FormData();
  formData.append('poster', file);
  const response = await fetch(`${API_URL}/movies/poster`, {
    method: 'POST',
    headers: adminHeaders(),
    body: formData,
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not upload poster');
  }
  return response.json();
}

export async function getScreeningSeats(screeningId) {
  const response = await fetch(`${API_URL}/movies/screenings/${screeningId}/seats`, {cache: 'no-store'});
  if (!response.ok) {
    throw new Error('Could not load screning seats')
  }
  return response.json();
}

export async function updateScreeningSeats(screeningId, blockedSeats) {
  const response = await fetch(`${API_URL}/movies/screenings/${screeningId}/seats`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ blockedSeats }),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not update screening seats');
  }
  return response.json();
}

export async function getBanners() {
const response = await fetch(`${API_URL}/banners`);
  if (!response.ok) {
    throw new Error('Could not load banners');
  }
  return response.json();
}

export async function updateBanner(id, changes) {
  const response = await fetch(`${API_URL}/banners/${id}`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(changes),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not save banner changes');
  }
  return response.json();
}

export async function createBanner(banner) {
  const response = await fetch(`${API_URL}/banners/manual`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(banner),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not create banner');
  }
  return response.json();
}

export async function deleteBanner(id) {
  const response = await fetch(`${API_URL}/banners/${id}`, { method: 'DELETE', headers: adminHeaders() });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not delete banner');
  }
  return response.json();
}

export async function uploadBannerImage(file) {
  const formData = new FormData();
  formData.append('banner', file);
  const response = await fetch(`${API_URL}/banners/upload`, { method: 'POST', headers: adminHeaders(), body: formData });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not upload banner image');
  }
  return response.json();
}

export async function getVoucherOffers() {
  const response = await fetch(`${API_URL}/vouchers`);
  if (!response.ok) throw new Error('Could not load voucher offers');
  return response.json();
}

export async function createVoucherOffer(offer) {
  const response = await fetch(`${API_URL}/vouchers`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(offer),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not create voucher offer');
  }
  return response.json();
}

export async function updateVoucherOffer(id, changes) {
  const response = await fetch(`${API_URL}/vouchers/${id}`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(changes),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not save voucher offer');
  }
  return response.json();
}

export async function deleteVoucherOffer(id) {
  const response = await fetch(`${API_URL}/vouchers/${id}`, { method: 'DELETE', headers: adminHeaders() });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not delete voucher offer');
  }
  return response.json();
}

export async function validatePromoCode(code, appliesTo) {
  const response = await fetch(`${API_URL}/promocodes/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, appliesTo }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Promo code is invalid or unavailable');
  }
  return response.json();
}

export async function uploadVoucherImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await fetch(`${API_URL}/vouchers/upload`, { method: 'POST', headers: adminHeaders(), body: formData });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Could not upload voucher image');
  }
  return response.json();
}

export async function createOrder(order) {
  const response = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  if (!response.ok) {
    let message = 'Payment failed';
    try {
      const body = await response.json();
      message = Array.isArray(body.message) ? body.message[0] : (body.message || message);
    } catch { /* keep default message */ }
    throw new Error(message);
  }
  return response.json();
}

export async function checkoutTicketCart(cart) {
  const response = await fetch(`${API_URL}/orders/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cart),
  });
  if (!response.ok) {
    let message = 'Could not complete cart checkout';
    try {
      const body = await response.json();
      message = Array.isArray(body.message) ? body.message[0] : (body.message || message);
    } catch { /* keep default message */ }
    throw new Error(message);
  }
  return response.json();
}

export async function lookupOrders(codes) {
  const response = await fetch(`${API_URL}/orders/lookup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codes }),
  });
  if (!response.ok) throw new Error('Could not load your orders');
  return response.json();
}

export async function clearPastTickets(codes) {
  const response = await fetch(`${API_URL}/orders/clear-past`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codes }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Could not clear past screenings');
  }
  return response.json();
}

export async function scanOrder(code) {
  const response = await fetch(`${API_URL}/orders/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Could not verify this ticket');
  }
  return response.json();
}
