import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

const FREE_SHIPPING_OVER = 2000; // EGP, matches the top bar message
const SHIPPING_FEE = 60;         // EGP, sample value: change it

export default function Cart() {
  const { items, subtotal, setQty, removeItem, clear } = useCart();
  const shipping = items.length === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  if (items.length === 0) {
    return (
      <main className="container">
        <h1>Your cart</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>Your cart is empty.</p>
        <Link to="/products" className="btn">Browse products</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>Your cart</h1>

      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((item) => (
            <li key={item.key} className="cart-row">
              <Link to={`/products/${item.slug}`} className="cart-thumb">
                {item.imageUrl
                  ? <img src={item.imageUrl} alt={item.name} />
                  : <span aria-hidden="true">🎮</span>}
              </Link>

              <div className="cart-info">
                <Link to={`/products/${item.slug}`} className="cart-name">{item.name}</Link>
                {item.color && <span className="muted">Color: {item.color}</span>}
                {item.option && <span className="muted">Amount: {item.option}</span>} {/* NEW LINE */}
                <span className="muted">{item.priceEgp.toLocaleString()} EGP each</span>
              </div>

              <div className="qty">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQty(item.key, item.qty - 1)}>−</button>
                <span>{item.qty}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQty(item.key, item.qty + 1)}>+</button>
              </div>

              <strong className="cart-line">{(item.qty * item.priceEgp).toLocaleString()} EGP</strong>

              <button type="button" className="cart-remove" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.key)}>✕</button>
            </li>
          ))}
        </ul>

        <aside className="cart-summary">
          <h2>Order summary</h2>
          <div className="sum-row"><span>Subtotal</span><span>{subtotal.toLocaleString()} EGP</span></div>
          <div className="sum-row">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'Free' : `${shipping.toLocaleString()} EGP`}</span>
          </div>
          {shipping > 0 && (
            <p className="muted">Add {(FREE_SHIPPING_OVER - subtotal).toLocaleString()} EGP more for free delivery.</p>
          )}
          <div className="sum-row total"><span>Total</span><span>{total.toLocaleString()} EGP</span></div>
          <button type="button" className="btn btn-pill" disabled>Checkout (next step)</button>
          <button type="button" className="btn btn-ghost" onClick={clear}>Clear cart</button>
        </aside>
      </div>
    </main>
  );
}