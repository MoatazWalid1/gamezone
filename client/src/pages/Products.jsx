import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useProducts } from '../api/useProducts.js';
import ProductCard from '../components/ProductCard.jsx';

export default function Products() {
  const { products, loading, error } = useProducts();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || 'All';

  const categories = useMemo(
    () => ['All', ...new Set(products.map((p) => p.category))],
    [products]
  );

  const visible = useMemo(() => {
    const term = search.toLowerCase();
    return products.filter((p) => {
      const matchesCategory = category === 'All' || p.category === category;
      const matchesSearch =
        p.name.toLowerCase().includes(term) || (p.brand || '').toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  function changeCategory(value) {
    const next = new URLSearchParams(params);
    if (value === 'All') next.delete('category');
    else next.set('category', value);
    setParams(next);
  }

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

      {loading && <p className="muted">Loading products...</p>}

      {error && (
        <div>
          <p>Couldn't load products. {error.message}</p>
          <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && (
        visible.length === 0 ? (
          <p>No products match your search.</p>
        ) : (
          <div className="grid">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )
      )}
    </main>
  );
}