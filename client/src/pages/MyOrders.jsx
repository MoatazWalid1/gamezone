import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { listMyOrders } from '../api/orders.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function MyOrders() {
  const auth = useAuth();
  const token = auth.accessToken ?? auth.token;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listMyOrders(token)
      .then((list) => active && setOrders(list))
      .catch((err) => active && setError(err.message || 'Could not load your orders.'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token]);

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>My orders</h1>

      {loading && <p className="muted">Loading your orders...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <>
          <p className="muted" style={{ margin: '8px 0 16px' }}>You haven't placed any orders yet.</p>
          <Link to="/products" className="btn">Browse products</Link>
        </>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {orders.map((o) => (
          <Link key={o.id} to={`/orders/${o.id}`} className="checkout-box order-card">
            <div>
              <strong>#{o.orderNumber || o.id}</strong>
              <p className="muted">
                {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ''}
              </p>
            </div>
            <StatusBadge status={o.status} />
            <strong>{Number(o.totalEgp).toLocaleString()} EGP</strong>
          </Link>
        ))}
      </div>
    </main>
  );
}