import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/useCart.js';
import { useAuth } from '../context/useAuth.js';
import {
  PAYMENT, listAddresses, createAddress, placeOrder, startPayment,
} from '../api/checkout.js';

const FREE_SHIPPING_OVER = 2000; // same as the backend: free only ABOVE this
const SHIPPING_FEE = 60;

// GUESS: match these names to addressFields in users.schemas.js
const emptyAddress = { fullName: '', phone: '', governorate: '', city: '', street: '' };

function validate(a) {
  const e = {};
  if (a.fullName.trim().length < 3) e.fullName = 'Enter your full name.';
  if (!/^01[0125]\d{8}$/.test(a.phone.trim())) e.phone = 'Enter a valid Egyptian mobile number (11 digits).';
  if (a.governorate.trim().length < 2) e.governorate = 'Enter your governorate.';
  if (a.city.trim().length < 2) e.city = 'Enter your city.';
  if (a.street.trim().length < 5) e.street = 'Enter your street and building (at least 5 characters).';
  return e;
}

const fields = [
  ['fullName', 'Full name', 'text'],
  ['phone', 'Mobile number', 'tel'],
  ['governorate', 'Governorate', 'text'],
  ['city', 'City', 'text'],
  ['street', 'Street and building', 'text'],
];

function messageFrom(err, fallback) {
  const first = err.details && err.details[0];
  return first ? `${err.message} (${first.path}: ${first.message})` : err.message || fallback;
}

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, clear } = useCart();
  const auth = useAuth();
  // GUESS: the token name in AuthProvider. If you get 401 errors, check useAuth's fields.
  const token = auth.accessToken ?? auth.token;

  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyAddress);
  const [touched, setTouched] = useState({});
  const [method, setMethod] = useState(PAYMENT.COD);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const errors = useMemo(() => validate(form), [form]);
  const hasDemo = items.some((i) => i.variantId < 0);
  const shipping = subtotal > FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  useEffect(() => {
    let active = true;
    listAddresses(token)
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        if (list.length) setAddressId(list[0].id);
        else setShowForm(true);
      })
      .catch((err) => active && setError(messageFrom(err, 'Could not load addresses.')))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [token]);

  function change(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function saveAddress(e) {
    e.preventDefault();
    setTouched({ fullName: true, phone: true, governorate: true, city: true, street: true });
    if (Object.keys(errors).length) return;
    setBusy(true);
    setError('');
    try {
      const created = await createAddress(token, form);
      setAddresses((l) => [created, ...l]);
      setAddressId(created.id);
      setShowForm(false);
      setForm(emptyAddress);
      setTouched({});
    } catch (err) {
      setError(messageFrom(err, 'Could not save the address.'));
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setError('');
    if (!addressId) return setError('Choose or add a delivery address.');
    setBusy(true);
    try {
      const order = await placeOrder(token, {
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.qty })),
        addressId,
        paymentMethod: method,
      });
      clear();
      if (method === PAYMENT.ONLINE) {
        const url = order.payment?.redirectUrl || (await startPayment(token, order.id));
        if (url) {
          window.location.href = url;
          return;
        }
      }
      navigate(`/order-success?number=${encodeURIComponent(order.orderNumber || order.id)}`);
    } catch (err) {
      setError(messageFrom(err, 'Could not place the order.'));
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <main className="container">
        <h1>Checkout</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>Your cart is empty.</p>
        <Link to="/products" className="btn">Browse products</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>Checkout</h1>

      {hasDemo && (
        <p className="form-error" role="alert">
          Some items in your cart are not available to order yet. Remove them from the <Link to="/cart" className="link">cart</Link> to continue.
        </p>
      )}

      <div className="cart-layout">
        <div>
          <section className="checkout-box">
            <h2>1. Delivery address</h2>
            {loading && <p className="muted">Loading addresses...</p>}

            {addresses.map((a) => (
              <label key={a.id} className="address-row">
                <input
                  type="radio"
                  name="address"
                  checked={addressId === a.id}
                  onChange={() => setAddressId(a.id)}
                />
                <span>
                  <strong>{a.fullName}</strong> · {a.phone}<br />
                  {a.street}, {a.city}, {a.governorate}
                </span>
              </label>
            ))}

            {!showForm && !loading && (
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(true)}>
                + Add a new address
              </button>
            )}

            {showForm && (
              <form onSubmit={saveAddress} noValidate className="address-form">
                {fields.map(([name, label, type]) => (
                  <div key={name} className="field">
                    <label htmlFor={name}>{label}</label>
                    <input
                      id={name}
                      name={name}
                      type={type}
                      value={form[name]}
                      onChange={change}
                      onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
                      aria-invalid={Boolean(touched[name] && errors[name])}
                      aria-describedby={`${name}-err`}
                    />
                    <small id={`${name}-err`} className="field-error" role="alert">
                      {touched[name] && errors[name]}
                    </small>
                  </div>
                ))}
                <div className="card-actions">
                  <button type="submit" className="btn" disabled={busy}>Save address</button>
                  {addresses.length > 0 && (
                    <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                  )}
                </div>
              </form>
            )}
          </section>

          <section className="checkout-box">
            <h2>2. Payment method</h2>
            <label className="address-row">
              <input
                type="radio"
                name="method"
                checked={method === PAYMENT.COD}
                onChange={() => setMethod(PAYMENT.COD)}
              />
              <span>Cash on delivery</span>
            </label>
            <label className="address-row">
              <input
                type="radio"
                name="method"
                checked={method === PAYMENT.ONLINE}
                onChange={() => setMethod(PAYMENT.ONLINE)}
              />
              <span>Pay online (card, test mode)</span>
            </label>
            <p className="muted">
              Digital codes (gift cards, V-Bucks) can only be paid online. If you order one with cash on delivery, the server will refuse it.
            </p>
          </section>
        </div>

        <aside className="cart-summary">
          <h2>Order summary</h2>
          {items.map((i) => (
            <div key={i.key} className="sum-row">
              <span>{i.qty} × {i.name}{i.variantName ? ` (${i.variantName})` : ''}</span>
              <span>{(i.qty * i.priceEgp).toLocaleString()} EGP</span>
            </div>
          ))}
          <div className="sum-row"><span>Subtotal</span><span>{subtotal.toLocaleString()} EGP</span></div>
          <div className="sum-row"><span>Shipping</span><span>{shipping === 0 ? 'Free' : `${shipping} EGP`}</span></div>
          <div className="sum-row total"><span>Total</span><span>{total.toLocaleString()} EGP</span></div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button
            type="button"
            className="btn btn-pill"
            disabled={busy || hasDemo || !addressId}
            onClick={submit}
          >
            {busy ? 'Please wait...' : 'Place order'}
          </button>
          <Link to="/cart" className="link">← Back to cart</Link>
        </aside>
      </div>
    </main>
  );
}