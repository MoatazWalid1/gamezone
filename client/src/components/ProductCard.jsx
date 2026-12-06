import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const hasColors = Boolean(product.colors?.length);
  const hasOptions = Boolean(product.options?.length);
  const defaultColor = hasColors ? product.colors.find((c) => c.stock > 0) : null;
  const stock = hasColors ? (defaultColor ? defaultColor.stock : 0) : product.stock;
  const image = product.colors?.[0]?.imageUrl || product.imageUrl;
  const showPhoto = Boolean(image) && !imgFailed;

  const price = hasOptions
    ? Math.min(...product.options.map((o) => o.priceEgp))
    : product.priceEgp;

  function handleAdd() {
    addItem(product, defaultColor, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <article className="card">
      <Link
        to={`/products/${product.slug}`}
        className={showPhoto ? 'card-img has-photo' : 'card-img'}
        aria-label={product.name}
      >
        <span className="card-fallback" aria-hidden="true">🎮</span>
        {showPhoto && (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
      </Link>

      <div className="card-body">
        <span className="badge">{product.category}</span>
        <h3>{product.name}</h3>
        {hasColors && (
          <div className="swatches" aria-label="Available colors">
            {product.colors.map((c) => (
              <span key={c.name} className="swatch" title={c.name} style={{ background: c.hex }} />
            ))}
          </div>
        )}
        <p className="price">
          {hasOptions ? 'From ' : ''}{price.toLocaleString()} EGP
        </p>

        <div className="card-actions">
          <Link to={`/products/${product.slug}`} className="btn">View</Link>
          {hasOptions ? (
            <Link to={`/products/${product.slug}`} className="btn btn-ghost">Choose</Link>
          ) : (
            <button
              type="button"
              className={added ? 'btn btn-ghost btn-added' : 'btn btn-ghost'}
              disabled={stock === 0}
              onClick={handleAdd}
            >
              {stock === 0 ? 'Sold out' : added ? '✓ Added' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}