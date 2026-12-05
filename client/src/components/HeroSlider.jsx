import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { heroSlides } from '../data/homeData.js';

export default function HeroSlider() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setActive((i) => (i + 1) % heroSlides.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  const s = heroSlides[active];

  return (
    <section
      className="hero-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-bg" style={{ '--hero-img': s.image ? `url(${s.image})` : 'none' }}>
        <div className="hero-content">
          <span className="hero-status">{s.status}</span>
          <h1 className="hero-title">{s.title}</h1>
          <p className="hero-sub">{s.sub}</p>
          <div className="chips">
            {s.platforms.map((p) => <span key={p} className="chip">{p}</span>)}
          </div>
          <div className="hero-buy">
            <div className="hero-price">
              <small>Price</small>
              <strong>EGP {s.priceEgp.toLocaleString()}</strong>
            </div>
            <Link to={s.link} className="btn btn-pill">{s.cta} →</Link>
          </div>
        </div>
      </div>

      <div className="hero-tabs-bar" role="tablist">
        {heroSlides.map((slide, i) => (
          <button
            key={slide.id}
            role="tab"
            aria-selected={i === active}
            className={i === active ? 'hero-tab active' : 'hero-tab'}
            onClick={() => setActive(i)}
          >
            {slide.tab}
          </button>
        ))}
      </div>
    </section>
  );
}