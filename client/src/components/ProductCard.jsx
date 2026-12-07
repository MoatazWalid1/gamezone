import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const single = product.variants.length === 1 ? product.variants[0] : null;
  const soldOut = product.stock === 0;
  const showPhoto = Boolean(product.imageUrl) && !imgFailed;
  const hasRange = product.minPrice !== product.maxPrice;
  const oldPrice = single && single.compareAt > single.priceEgp ? single.compareAt : null;

  function handleAdd() {
    addItem(product, single, 1);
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
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
      </Link>

      <div className="card-body">
        <span className="badge">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="price">
          {hasRange ? 'From ' : ''}{product.minPrice.toLocaleString()} EGP
          {oldPrice && <span className="old-price">{oldPrice.toLocaleString()}</span>}
        </p>

        <div className="card-actions">
          <Link to={`/products/${product.slug}`} className="btn">View</Link>
          {single ? (
            <button
              type="button"
              className={added ? 'btn btn-ghost btn-added' : 'btn btn-ghost'}
              disabled={soldOut}
              onClick={handleAdd}
            >
              {soldOut ? 'Sold out' : added ? '✓ Added' : 'Add'}
            </button>
          ) : (
            <Link to={`/products/${product.slug}`} className="btn btn-ghost">
              {soldOut ? 'Sold out' : 'Choose'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}