import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.js';
import { listAllOrders, ORDER_STATUSES } from '../../api/admin.js';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function AdminOrders() {
  const auth = useAuth();
  const token = auth.accessToken ?? auth.token;

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState({ key: '', items: [], pagination: null, error: '' });

  const key = `${page}|${status}`;
  const loading = result.key !== key;

  useEffect(() => {
    let active = true;
    listAllOrders(token, { page, status })
      .then(({ items, pagination }) => {
        if (active) setResult({ key, items, pagination, error: '' });
      })
      .catch((err) => {
        if (active) setResult({ key, items: [], pagination: null, error: err.message || 'Could not load orders.' });
      });
    return () => { active = false; };
  }, [token, page, status, key]);

  const totalPages = result.pagination?.totalPages ?? 1;
  // Also filter here, in case the server ignores the status filter
  const shown = status
    ? result.items.filter((o) => String(o.status).toUpperCase() === status)
    : result.items;

  function changeStatus(e) {
    setStatus(e.target.value);
    setPage(1);
  }

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>Admin · Orders</h1>

      <div className="filters">
        <select aria-label="Filter by status" value={status} onChange={changeStatus}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s.toLowerCase()}</option>
          ))}
        </select>
      </div>

      {loading && <p className="muted">Loading orders...</p>}
      {!loading && result.error && <p className="form-error" role="alert">{result.error}</p>}
      {!loading && !result.error && shown.length === 0 && <p className="muted">No orders found.</p>}

      {!loading && shown.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td>#{o.orderNumber || o.id}</td>
                <td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : ''}</td>
                <td><StatusBadge status={o.status} /></td>
                <td>{Number(o.totalEgp).toLocaleString()} EGP</td>
                <td><Link to={`/admin/orders/${o.id}`} className="link">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="pager">
        <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ← Previous
        </button>
        <span className="muted">Page {page} of {totalPages}</span>
        <button type="button" className="btn btn-ghost" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
          Next →
        </button>
      </div>
    </main>
  );
}