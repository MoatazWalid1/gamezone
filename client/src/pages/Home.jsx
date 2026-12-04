import { mockProducts } from '../data/mockProducts.js';

export default function Home() {
  return (
    <main style={{ padding: 16 }}>
      <h1>GameZone</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {mockProducts.map((p) => (
          <div key={p.id} style={{ border: '1px solid #444', padding: 12, borderRadius: 8 }}>
            <h3>{p.name}</h3>
            <p>{p.category}</p>
            <strong>{p.priceEgp.toLocaleString()} EGP</strong>
          </div>
        ))}
      </div>
    </main>
  );
}