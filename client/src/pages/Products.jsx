import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { mockProducts } from '../data/mockProducts.js';

const categories = ['All', ...new Set(mockProducts.map((p) => p.category))];

export default function Products() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || 'All';

  function changeCategory(value) {
    const next = new URLSearchParams(params);
    if (value === 'All') next.delete('category');
    else next.set('category', value);
    setParams(next);
  }

  const visible = useMemo(() => {
    return mockProducts.filter((p) => {
      const matchesCategory = category === 'All' || p.category === category;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  return (
    <main className="container">
      <h1 style={{ marginBottom: 8 }}>Products</h1>

      {search && (
        <p className="muted" style={{ marginBottom: 16 }}>
          Results for "{search}" · <Link to="/products" className="link">Clear</Link>
        </p>
      )}

      <div className="filters">
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => changeCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <p>No products match your search.</p>
      ) : (
        <div className="grid">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}