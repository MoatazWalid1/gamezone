import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  return (
    <article className="card">
      <div className="card-img">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} />
          : <span aria-hidden="true">🎮</span>}
      </div>
      <div className="card-body">
        <span className="badge">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="price">{product.priceEgp.toLocaleString()} EGP</p>
        <Link to={`/products/${product.slug}`} className="btn">View</Link>
      </div>
    </article>
  );
}