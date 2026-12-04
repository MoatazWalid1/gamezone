import { useParams, Link } from 'react-router-dom';
import { mockProducts } from '../data/mockProducts.js';
import { useCart } from '../context/useCart.js';

export default function ProductDetails() {
  const { slug } = useParams();
  const { add } = useCart();
  const product = mockProducts.find((p) => p.slug === slug);

  if (!product) {
    return (
      <main className="container">
        <p>Product not found.</p>
        <Link to="/products" className="btn">Back to products</Link>
      </main>
    );
  }

  return (
    <main className="container details">
      <div className="card-img details-img">
        {product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <span aria-hidden="true">🎮</span>}
      </div>
      <div>
        <span className="badge">{product.category}</span>
        <h1>{product.name}</h1>
        <p className="price" style={{ fontSize: '1.5rem', margin: '12px 0' }}>
          {product.priceEgp.toLocaleString()} EGP
        </p>
        <p style={{ color: 'var(--muted)', marginBottom: 16 }}>
          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
        </p>
        <button className="btn" disabled={product.stock === 0} onClick={() => add(product)}>
          Add to cart
        </button>
      </div>
    </main>
  );
}