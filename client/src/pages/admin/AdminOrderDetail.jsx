import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';
import { getOrder } from '../../api/orders.js';
import { updateOrderStatus, ORDER_STATUSES } from '../../api/admin.js';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const auth = useAuth();
  const token = auth.accessToken ?? auth.token;

  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getOrder(token, id)
      .then((o) => active && setOrder(o))
      .catch((err) => active && setLoadError(err.message || 'Could not load this order.'));
    return () => { active = false; };
  }, [token, id]);

  const current = order && String(order.id) === id ? order : null;

  if (!current && !loadError) {
    return <main className="container"><p className="muted">Loading order...</p></main>;
  }

  if (!current) {
    return (
      <main className="container">
        <h1>Order not found</h1>
        <p className="form-error" role="alert">{loadError}</p>
        <Link to="/admin/orders" className="btn" style={{ marginTop: 12 }}>Back to orders</Link>
      </main>
    );
  }

  const currentStatus = String(current.status).toUpperCase();
  const selected = newStatus || currentStatus;
  const a = current.address;
  const customer = current.user; // shown only if the API includes it
  const payment = current.payment;

  async function save() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateOrderStatus(token, id, selected);
      setOrder(await getOrder(token, id));
      setNewStatus('');
      setMessage('Status updated.');
    } catch (err) {
      const first = err.details && err.details[0];
      setError(first ? `${err.message} (${first.path}: ${first.message})` : err.message || 'Could not update the status.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <p className="muted breadcrumb">
        <Link to="/admin/orders">Orders</Link> / #{current.orderNumber || current.id}
      </p>
      <h1 style={{ margin: '8px 0 16px' }}>
        Order #{current.orderNumber || current.id} <StatusBadge status={current.status} />
      </h1>

      <div className="cart-layout">
        <div>
          <section className="checkout-box">
            <h2>Items</h2>
            {(current.items || []).map((it) => (
              <div key={it.id} className="sum-row">
                <span>
                  {it.quantity} × {it.productName}{it.variantName ? ` (${it.variantName})` : ''}
                </span>
                <span>{Number(it.totalPriceEgp).toLocaleString()} EGP</span>
              </div>
            ))}
          </section>

          {customer && (
            <section className="checkout-box">
              <h2>Customer</h2>
              <p>{customer.fullName}<br />{customer.email}</p>
            </section>
          )}

          {a && (
            <section className="checkout-box">
              <h2>Delivery address</h2>
              <p>{a.street}<br />{a.city}, {a.governorate}</p>
            </section>
          )}
        </div>

        <aside className="cart-summary">
          <h2>Update status</h2>
          <select
            aria-label="Order status"
            value={selected}
            onChange={(e) => setNewStatus(e.target.value)}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s.toLowerCase()}</option>
            ))}
          </select>
          <button type="button" className="btn btn-pill" disabled={busy || selected === currentStatus} onClick={save}>
            {busy ? 'Saving...' : 'Save status'}
          </button>
          {message && <p role="status" style={{ color: '#5fd38d' }}>{message}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}

          <hr />
          <div className="sum-row"><span>Subtotal</span><span>{Number(current.subtotalEgp).toLocaleString()} EGP</span></div>
          <div className="sum-row"><span>Shipping</span><span>{Number(current.shippingEgp) === 0 ? 'Free' : `${Number(current.shippingEgp)} EGP`}</span></div>
          <div className="sum-row total"><span>Total</span><span>{Number(current.totalEgp).toLocaleString()} EGP</span></div>
          {payment && (
            <p className="muted">
              Payment: {String(payment.method || '').toLowerCase().replaceAll('_', ' ')} · {String(payment.status || '').toLowerCase()}
            </p>
          )}
        </aside>
      </div>
    </main>
  );
}