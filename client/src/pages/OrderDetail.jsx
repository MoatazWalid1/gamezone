import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { getOrder, cancelOrder } from '../api/orders.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const auth = useAuth();
  const token = auth.accessToken ?? auth.token;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    return getOrder(token, id)
      .then(setOrder)
      .catch((err) => setError(err.message || 'Could not load this order.'))
      .finally(() => setLoading(false));
  }, [token, id]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    setError('');
    try {
      await cancelOrder(token, id);
      await load();
    } catch (err) {
      setError(err.message || 'Could not cancel the order.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="container"><p className="muted">Loading order...</p></main>;

  if (!order) {
    return (
      <main className="container">
        <h1>Order not found</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Link to="/orders" className="btn" style={{ marginTop: 12 }}>Back to my orders</Link>
      </main>
    );
  }

  const a = order.address;
  // GUESS: digital codes may be item.codes or item.digitalCodes. Check a real digital order.
  const codes = (order.items || []).flatMap((i) => i.codes || i.digitalCodes || []);
  const isPending = String(order.status).toUpperCase() === 'PENDING';
  const paymentStatus = order.payment?.status ?? order.paymentStatus;

  return (
    <main className="container">
      <p className="muted breadcrumb"><Link to="/orders">My orders</Link> / #{order.orderNumber || order.id}</p>
      <h1 style={{ margin: '8px 0 16px' }}>
        Order #{order.orderNumber || order.id} <StatusBadge status={order.status} />
      </h1>

      <div className="cart-layout">
        <div>
          <section className="checkout-box">
            <h2>Items</h2>
            {(order.items || []).map((it) => (
              <div key={it.id} className="sum-row">
                <span>
                  {it.quantity} × {it.productName}
                  {it.variantName ? ` (${it.variantName})` : ''}
                </span>
                <span>{Number(it.totalPriceEgp).toLocaleString()} EGP</span>
              </div>
            ))}
          </section>

          {a && (
            <section className="checkout-box">
              <h2>Delivery address</h2>
              <p>
                {a.street}<br />
                {a.city}, {a.governorate}
              </p>
            </section>
          )}

          {codes.length > 0 && (
            <section className="checkout-box">
              <h2>Your digital codes</h2>
              {codes.map((c, i) => (
                <code key={i} className="code-box">{typeof c === 'string' ? c : c.code}</code>
              ))}
            </section>
          )}
        </div>

        <aside className="cart-summary">
          <h2>Summary</h2>
          <div className="sum-row"><span>Subtotal</span><span>{Number(order.subtotalEgp).toLocaleString()} EGP</span></div>
          <div className="sum-row"><span>Shipping</span><span>{Number(order.shippingEgp) === 0 ? 'Free' : `${Number(order.shippingEgp)} EGP`}</span></div>
          <div className="sum-row total"><span>Total</span><span>{Number(order.totalEgp).toLocaleString()} EGP</span></div>
          {paymentStatus && <p className="muted">Payment: {String(paymentStatus).toLowerCase()}</p>}

          {error && <p className="form-error" role="alert">{error}</p>}
          {isPending && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={cancel}>
              {busy ? 'Cancelling...' : 'Cancel order'}
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}