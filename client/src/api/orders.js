import { apiRequest } from './http.js';

export async function listMyOrders(token) {
  const res = await apiRequest('/api/v1/orders', { token });
  // GUESS: the list may be res.data, res.data.items or res.items
  return res.data?.items || res.data || res.items || [];
}

export async function getOrder(token, id) {
  const res = await apiRequest(`/api/v1/orders/${id}`, { token });
  return res.data;
}

export async function cancelOrder(token, id) {
  const res = await apiRequest(`/api/v1/orders/${id}/cancel`, { method: 'POST', token });
  return res.data;
}