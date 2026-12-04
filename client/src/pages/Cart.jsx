import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

export default function Cart() {
  const { items, total, setQty, remove, clear } = useCart();

  if (items.length === 0) {
    return (
      <main className="container">
        <h1>Your cart is empty</h1>
        <p style={{ margin: '12px 0' }}>Find something you like.</p>
        <Link to="/products" className="btn">Browse products</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>Cart</h1>
      <div className="cart-list">
        {items.map((i) => (
          <div key={i.id} className="cart-row">
            <Link to={`/products/${i.slug}`}>{i.name}</Link>
            <input
              type="number"
              min="1"
              aria-label={`Quantity for ${i.name}`}
              value={i.quantity}
              onChange={(e) => setQty(i.id, Number(e.target.value) || 1)}
            />
            <strong>{(i.priceEgp * i.quantity).toLocaleString()} EGP</strong>
            <button className="btn btn-ghost" onClick={() => remove(i.id)}>Remove</button>
          </div>
        ))}
      </div>
      <p className="cart-total">Total: {total.toLocaleString()} EGP</p>
      <button className="btn btn-ghost" onClick={clear}>Clear cart</button>{' '}
      <button className="btn" disabled>Checkout (coming soon)</button>
    </main>
  );
}