import { apiRequest } from './http.js';

// GUESS: check these words against the status list in orders.service.js.
// The server refuses a wrong jump and the page shows its message, so a wrong guess is harmless.
export const ORDER_STATUSES = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

// An ADMIN or STAFF token returns every customer's orders
export async function listAllOrders(token, { page = 1, limit = 10, status = '' } = {}) {
  const q = new URLSearchParams({ page, limit });
  if (status) q.set('status', status);
  const res = await apiRequest(`/api/v1/orders?${q}`, { token });
  return {
    items: res.data?.items || res.data || res.items || [],
    pagination: res.pagination || res.data?.pagination || null,
  };
}

export async function updateOrderStatus(token, id, status) {
  const res = await apiRequest(`/api/v1/orders/${id}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
  return res.data;
}