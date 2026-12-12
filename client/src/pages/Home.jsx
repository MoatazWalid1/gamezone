import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../api/useProducts.js';
import HeroSlider from '../components/HeroSlider.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { giftBrands } from '../data/homeData.js';

// Store hardware categories shown with blurred product photo backgrounds
const GEAR_TILES = [
  { id: 'consoles', category: 'Consoles', title: 'Consoles', sub: 'PS5 · Xbox · Handhelds' },
  { id: 'controllers', category: 'Controllers', title: 'Controllers', sub: 'DualSense · Xbox · Pro Pads' },
  { id: 'peripherals', category: 'Peripherals', title: 'Peripherals', sub: 'Headsets · Mice · Keyboards' },
  { id: 'chairs', category: 'Gaming Chairs', title: 'Gaming Chairs', sub: 'DXRacer · Cougar · Ergonomic' },
];

// Upcoming pre-order games linked to their real product pages
const UPCOMING_RELEASES = [
  { id: 'p4r', slug: 'persona-4-revival', name: 'Persona 4 Revival', platform: 'PS5 / Xbox / PC', date: '2027-02-18', image: '/upcoming/persona-4-revival.jpg' },
  { id: 'p6', slug: 'persona-6', name: 'Persona 6', platform: 'PS5 / Xbox / PC / Switch 2', date: '2027-09-15', image: '/upcoming/persona-6.jpg' },
  { id: 'judas', slug: 'judas', name: 'Judas', platform: 'PS5 / Xbox / PC', date: '2027-11-10', image: '/upcoming/judas.jpg' },
  { id: 'w4', slug: 'the-witcher-4', name: 'The Witcher 4', platform: 'PS5 / Xbox / PC', date: '2028-05-15', image: '/upcoming/the-witcher-4.jpg' },
];
const UPCOMING_SLUGS = new Set(UPCOMING_RELEASES.map((g) => g.slug));

function BrowseProducts({ products, loading, error }) {
  const [category, setCategory] = useState('All');

  const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))];
  // Keep upcoming pre-orders in the Coming Soon section instead of Browse
  const regular = products.filter((p) => !UPCOMING_SLUGS.has(p.slug));
  const filtered = category === 'All' ? regular : regular.filter((p) => p.category === category);
  // Show a single row of 5 products on the home page
  const visible = filtered.slice(0, 5);
  const moreUrl = category === 'All' ? '/products' : `/products?category=${encodeURIComponent(category)}`;

  return (
    <section className="section" id="browse">
      <div className="section-head">
        <div>
          <h2>Browse products</h2>
          <p className="muted">Games, consoles and gear delivered across Egypt.</p>
        </div>
        <Link to={moreUrl} className="link">View all</Link>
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
        <>
          <div className="grid">
            {visible.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="browse-more">
            <Link to={moreUrl} className="btn btn-ghost">More →</Link>
          </div>
        </>
      )}
    </section>
  );
}

function CategoryTiles({ products }) {
  return (
    <section className="tiles">
      {GEAR_TILES.map((t) => {
        // Pick the first product photo from each category for the blurred background
        const sample = products.find((p) => p.category === t.category && p.imageUrl);
        return (
          <Link
            key={t.id}
            to={`/products?category=${encodeURIComponent(t.category)}`}
            className="tile tile-photo"
          >
            {sample && <img src={sample.imageUrl} alt="" className="tile-bg" aria-hidden="true" />}
            <div className="tile-content">
              <small>Category</small>
              <h3>{t.title}</h3>
              <p>{t.sub}</p>
              <span className="tile-link">Shop {t.title} →</span>
            </div>
          </Link>
        );
      })}
    </section>
  );
}

function NewArrivals({ products }) {
  // Use games with landscape RAWG covers so every card fits cleanly
  const games = products.filter(
    (p) => p.category === 'Games' && p.imageUrl && p.imageUrl.includes('rawg.io')
  );

  const featured = games[0];
  const smallCards = games.slice(1, 5);

  if (!featured) return null;

  const shortDesc = featured.description && featured.description.length > 140
    ? `${featured.description.slice(0, 137)}...`
    : featured.description;

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>New arrivals</h2>
          <p className="muted">The latest games added to the store.</p>
        </div>
        <Link to="/products?category=Games" className="link">View all</Link>
      </div>

      <div className="arrivals">
        <article className="featured">
          <div className="featured-cover">
            <img src={featured.imageUrl} alt={featured.name} />
          </div>
          <div>
            <span className="badge-pill">{featured.brand || featured.category}</span>
            <h3>{featured.name}</h3>
            {shortDesc && <p className="muted">{shortDesc}</p>}
            <p className="price">{featured.minPrice.toLocaleString()} EGP</p>
            <Link to={`/products/${featured.slug}`} className="btn">View game</Link>
          </div>
        </article>

        <div className="small-grid">
          {smallCards.map((p) => (
            <Link key={p.id} to={`/products/${p.slug}`} className="small-card">
              <div className="small-icon">
                <img src={p.imageUrl} alt={p.name} />
              </div>
              <div>
                <h4>{p.name}</h4>
                <p className="price">{p.minPrice.toLocaleString()} EGP</p>
              </div>
            </Link>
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
        {UPCOMING_RELEASES.map((g) => (
          <article key={g.id} className="release">
            <div className="release-days">
              <strong>{daysUntil(g.date)}</strong> days
            </div>
            <div className="release-cover">
              <img src={g.image} alt={g.name} />
            </div>
            <h4>{g.name}</h4>
            <span className="muted">{g.platform}</span>
            <Link to={`/products/${g.slug}`} className="btn btn-small">Pre-order</Link>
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
        <Link to="/products?category=Digital" className="link">Shop all gift cards</Link>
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
                <Link key={a} to="/products?category=Digital" className="amount">
                  {a.toLocaleString()} EGP
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { products, loading, error } = useProducts();

  return (
    <main>
      <HeroSlider />
      <div className="container">
        <BrowseProducts products={products} loading={loading} error={error} />
        <CategoryTiles products={products} />
        <NewArrivals products={products} />
        <ComingSoon />
        <GiftCards />
      </div>
    </main>
  );
}