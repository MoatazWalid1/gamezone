import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../api/useProducts.js';
import HeroSlider from '../components/HeroSlider.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { platforms, featuredArrival, smallArrivals, comingSoon, giftBrands } from '../data/homeData.js';

function BrowseProducts() {
  const { products, loading, error } = useProducts();
  const [category, setCategory] = useState('All');

  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const visible = (category === 'All' ? products : products.filter((p) => p.category === category)).slice(0, 8);

  return (
    <section className="section" id="browse">
      <div className="section-head">
        <div>
          <h2>Browse products</h2>
          <p className="muted">Games, consoles and gear delivered across Egypt.</p>
        </div>
        <Link to="/products" className="link">View all</Link>
      </div>

      <div className="chip-row">
        {categories.map((c) => (
          <button
            key={c}
            className={c === category ? 'chip-btn active' : 'chip-btn'}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {loading && <p className="muted">Loading products...</p>}
      {error && <p>Couldn't load products. {error.message}</p>}
      {!loading && !error && (
        <div className="grid">
          {visible.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}

function PlatformTiles() {
  return (
    <section className="tiles">
      {platforms.map((p) => (
        <Link key={p.id} to="/products" className="tile" style={{ background: p.bg }}>
          <small>Platform</small>
          <h3>{p.name}</h3>
          <p>{p.sub}</p>
          <span className="tile-link">Shop {p.name} →</span>
        </Link>
      ))}
    </section>
  );
}

function NewArrivals() {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>New arrivals</h2>
          <p className="muted">The latest games and gear.</p>
        </div>
        <Link to="/products" className="link">View all</Link>
      </div>

      <div className="arrivals">
        <article className="featured">
          <div className="featured-cover" aria-hidden="true">🎮</div>
          <div>
            <span className="badge-pill">{featuredArrival.platform}</span>
            <h3>{featuredArrival.name}</h3>
            <p className="muted">{featuredArrival.desc}</p>
            <p className="price">{featuredArrival.priceEgp.toLocaleString()} EGP</p>
            <button className="btn">Add to cart</button>
          </div>
        </article>

        <div className="small-grid">
          {smallArrivals.map((p) => (
            <article key={p.id} className="small-card">
              <div className="small-icon" aria-hidden="true">{p.icon}</div>
              <div>
                <h4>{p.name}</h4>
                <p className="price">{p.priceEgp.toLocaleString()} EGP</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function daysUntil(date) {
  return Math.max(0, Math.ceil((new Date(date) - new Date()) / 86400000));
}

function ComingSoon() {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Coming soon</h2>
          <p className="muted">Pre-order now and get it on release day.</p>
        </div>
      </div>

      <div className="timeline">
        {comingSoon.map((g) => (
          <article key={g.id} className="release">
            <div className="release-days">
              <strong>{daysUntil(g.date)}</strong> days
            </div>
            <div className="release-cover" aria-hidden="true">🎮</div>
            <h4>{g.name}</h4>
            <span className="muted">{g.platform}</span>
            <button className="btn btn-small">Pre-order</button>
          </article>
        ))}
      </div>
    </section>
  );
}

function GiftCards() {
  const [brand, setBrand] = useState(giftBrands[0]);

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>Gift cards &amp; top-ups</h2>
          <p className="muted">Instant digital codes for every store and game.</p>
        </div>
        <Link to="/products" className="link">Shop all gift cards</Link>
      </div>

      <div className="gift-box">
        <div className="gift-tabs" role="tablist">
          {giftBrands.map((b) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={b.id === brand.id}
              className={b.id === brand.id ? 'tab active' : 'tab'}
              onClick={() => setBrand(b)}
            >
              {b.icon} {b.name}
            </button>
          ))}
        </div>

        <div className="gift-body">
          <div className="gift-card-preview">
            <span>{brand.icon}</span>
            <strong>{brand.name}</strong>
          </div>
          <div>
            <h3>{brand.name}</h3>
            <p className="muted">Choose an amount. The code is sent to you after payment.</p>
            <div className="amounts">
              {brand.amounts.map((a) => (
                <button key={a} className="amount">{a.toLocaleString()} EGP</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <HeroSlider />
      <div className="container">
        <BrowseProducts />
        <PlatformTiles />
        <NewArrivals />
        <ComingSoon />
        <GiftCards />
      </div>
    </main>
  );
}