import { apiRequest } from './http.js';

// GUESS: check these values against the orders schema (paymentMethod)
export const PAYMENT = { COD: 'COD', ONLINE: 'ONLINE' };

export async function listAddresses(token) {
  const res = await apiRequest('/api/v1/addresses', { token });
  return res.data || [];
}

export async function createAddress(token, address) {
  const res = await apiRequest('/api/v1/addresses', { method: 'POST', body: address, token });
  return res.data;
}

export async function placeOrder(token, { items, addressId, paymentMethod }) {
  const res = await apiRequest('/api/v1/orders', {
    method: 'POST',
    body: { items, addressId, paymentMethod },
    token,
  });
  return res.data;
}

// Returns the Paymob page address for an online order
export async function startPayment(token, orderId) {
  const res = await apiRequest(`/api/v1/payments/${orderId}/session`, { method: 'POST', token });
  const d = res.data || res;
  return d.redirectUrl || d.paymentUrl || d.url;
}