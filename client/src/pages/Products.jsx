import { useMemo, useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';
import { mockProducts } from '../data/mockProducts.js';

const categories = ['All', ...new Set(mockProducts.map((p) => p.category))];

export default function Products() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const visible = useMemo(() => {
    return mockProducts.filter((p) => {
      const matchesCategory = category === 'All' || p.category === category;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  return (
    <main className="container">
      <h1 style={{ marginBottom: 16 }}>Products</h1>

      <div className="filters">
        <input
          type="search"
          placeholder="Search products..."
          aria-label="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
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