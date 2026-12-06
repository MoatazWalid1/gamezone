import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { useCart } from '../context/useCart.js';
import { mockProducts } from '../data/mockProducts.js';

export default function ProductDetails() {
  const { slug } = useParams();
  const product = mockProducts.find((p) => p.slug === slug);
  const { addItem } = useCart();

  const [colorIndex, setColorIndex] = useState(0);
  const [optionIndex, setOptionIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [failedSrc, setFailedSrc] = useState('');
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <main className="container">
        <h1>Product not found</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>This product doesn't exist or was removed.</p>
        <Link to="/products" className="btn">Back to products</Link>
      </main>
    );
  }

  const color = product.colors?.[colorIndex];
  const option = product.options?.[optionIndex];
  const image = color?.imageUrl || product.imageUrl;
  const price = option ? option.priceEgp : product.priceEgp;
  const stock = option ? option.stock : color ? color.stock : product.stock;
  const showImage = image && failedSrc !== image;

  const related = mockProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  function chooseColor(i) {
    setColorIndex(i);
    setQty(1);
    setAdded(false);
  }

  function chooseOption(i) {
    setOptionIndex(i);
    setQty(1);
    setAdded(false);
  }

  function handleAdd() {
    addItem(product, color, qty, option);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <main className="container">
      <p className="muted breadcrumb">
        <Link to="/">Home</Link> / <Link to="/products">Products</Link> / {product.name}
      </p>

      <div className="details">
        <div className="details-image">
          {showImage
            ? <img src={image} alt={`${product.name}${color ? ` in ${color.name}` : ''}`} onError={() => setFailedSrc(image)} />
            : <span aria-hidden="true">🎮</span>}
        </div>

        <div className="details-info">
          <span className="badge-pill">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="details-price">{price.toLocaleString()} EGP</p>
          {product.description && <p className="muted">{product.description}</p>}

          {product.colors && (
            <div className="option">
              <p className="option-label">Color: <strong>{color.name}</strong></p>
              <div className="color-options">
                {product.colors.map((c, i) => (
                  <button
                    key={c.name}
                    type="button"
                    className={i === colorIndex ? 'color-btn active' : 'color-btn'}
                    onClick={() => chooseColor(i)}
                    aria-pressed={i === colorIndex}
                    disabled={c.stock === 0}
                  >
                    <span className="swatch" style={{ background: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.options && (
            <div className="option">
              <p className="option-label">
                {product.optionLabel || 'Option'}: <strong>{option.name}</strong>
              </p>
              <div className="color-options">
                {product.options.map((o, i) => (
                  <button
                    key={o.name}
                    type="button"
                    className={i === optionIndex ? 'color-btn active' : 'color-btn'}
                    onClick={() => chooseOption(i)}
                    aria-pressed={i === optionIndex}
                    disabled={o.stock === 0}
                  >
                    {o.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className={stock > 0 ? 'stock in' : 'stock out'}>
            {stock === 0 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock'}
          </p>

          <div className="buy-row">
            <div className="qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(stock, q + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button
              type="button"
              className={added ? 'btn btn-pill btn-added' : 'btn btn-pill'}
              disabled={stock === 0}
              onClick={handleAdd}
            >
              {added ? '✓ Added' : 'Add to cart'}
            </button>
            {added && <Link to="/cart" className="link">View cart →</Link>}
          </div>

          <ul className="perks">
            <li>🚚 Delivery across Egypt</li>
            <li>💵 Cash on delivery available</li>
          </ul>

          {product.specs && (
            <table className="specs">
              <tbody>
                {product.specs.map(([k, v]) => (
                  <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <h2 style={{ marginBottom: 16 }}>You may also like</h2>
          <div className="grid">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </main>
  );
}