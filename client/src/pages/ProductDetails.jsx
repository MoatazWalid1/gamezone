import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProducts } from '../api/useProducts.js';
import ProductCard from '../components/ProductCard.jsx';
import { useCart } from '../context/useCart.js';

function ProductView({ product, related }) {
  const { addItem } = useCart();
  const [variantIndex, setVariantIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [failedSrc, setFailedSrc] = useState('');
  const [added, setAdded] = useState(false);

  const variant = product.variants[variantIndex];
  const image = variant.imageUrl || product.imageUrl;
  const showImage = image && failedSrc !== image;
  const onSale = variant.compareAt && variant.compareAt > variant.priceEgp;
  const isDigital = product.fulfillmentType === 'CODE';

  function chooseVariant(i) {
    setVariantIndex(i);
    setQty(1);
    setAdded(false);
  }

  function handleAdd() {
    addItem(product, variant, qty);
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
            ? <img src={image} alt={product.name} onError={() => setFailedSrc(image)} />
            : <span aria-hidden="true">🎮</span>}
        </div>

        <div className="details-info">
          <span className="badge-pill">{product.category}</span>
          <h1>{product.name}</h1>
          {product.brand && <p className="muted">Brand: {product.brand}</p>}
          <p className="details-price">
            {variant.priceEgp.toLocaleString()} EGP
            {onSale && <span className="old-price">{variant.compareAt.toLocaleString()} EGP</span>}
          </p>
          {product.description && <p className="muted">{product.description}</p>}

          {product.variants.length > 1 && (
            <div className="option">
              <p className="option-label">Option: <strong>{variant.name}</strong></p>
              <div className="color-options">
                {product.variants.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    className={i === variantIndex ? 'color-btn active' : 'color-btn'}
                    onClick={() => chooseVariant(i)}
                    aria-pressed={i === variantIndex}
                    disabled={v.stock === 0}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className={variant.stock > 0 ? 'stock in' : 'stock out'}>
            {variant.stock === 0 ? 'Out of stock' : variant.stock <= 5 ? `Only ${variant.stock} left` : 'In stock'}
          </p>

          <div className="buy-row">
            <div className="qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(variant.stock, q + 1))} aria-label="Increase quantity">+</button>
            </div>
            <button
              type="button"
              className={added ? 'btn btn-pill btn-added' : 'btn btn-pill'}
              disabled={variant.stock === 0}
              onClick={handleAdd}
            >
              {added ? '✓ Added' : 'Add to cart'}
            </button>
            {added && <Link to="/cart" className="link">View cart →</Link>}
          </div>

          <ul className="perks">
            {isDigital ? (
              <li>⚡ Digital code delivered after payment</li>
            ) : (
              <>
                <li>🚚 Delivery across Egypt</li>
                <li>💵 Cash on delivery available</li>
              </>
            )}
          </ul>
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

export default function ProductDetails() {
  const { slug } = useParams();
  const { products, loading, error } = useProducts();

  if (loading) {
    return (
      <main className="container">
        <p className="muted">Loading product...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="container">
        <h1>Something went wrong</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>{error.message}</p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }

  const product = products.find((p) => p.slug === slug);

  if (!product || product.variants.length === 0) {
    return (
      <main className="container">
        <h1>Product not found</h1>
        <p className="muted" style={{ margin: '8px 0 16px' }}>This product doesn't exist or was removed.</p>
        <Link to="/products" className="btn">Back to products</Link>
      </main>
    );
  }

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return <ProductView key={product.slug} product={product} related={related} />;
}