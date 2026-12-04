import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { mockProducts } from '../data/mockProducts.js';

export default function Home() {
  return (
    <main className="container">
      <section className="hero">
        <h1>Level up your setup</h1>
        <p>Consoles, controllers, games and digital top-ups, delivered across Egypt.</p>
        <Link to="/products" className="btn">Shop now</Link>
      </section>

      <h2 style={{ marginBottom: 16 }}>Featured</h2>
      <div className="grid">
        {mockProducts.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </main>
  );
}