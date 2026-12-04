import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const hasColors = Boolean(product.colors?.length);
  const image = product.colors?.[0]?.imageUrl || product.imageUrl;

  return (
    <article className="card">
      <Link
        to={`/products/${product.slug}`}
        className={image ? 'card-img has-photo' : 'card-img'}
        aria-label={product.name}
      >
        <span className="card-fallback" aria-hidden="true">🎮</span>
        {image && (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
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
        <p className="price">{product.priceEgp.toLocaleString()} EGP</p>

        <div className="card-actions">
          <Link to={`/products/${product.slug}`} className="btn">View</Link>
          {!hasColors && (
            <button
              type="button"
              className="btn btn-ghost"
              disabled={product.stock === 0}
              onClick={() => addItem(product)}
            >
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}