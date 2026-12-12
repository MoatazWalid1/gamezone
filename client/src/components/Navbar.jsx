import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { useCart } from '../context/useCart.js';

const menu = [
  { label: 'All', category: '' },
  { label: 'Video Games', category: 'Games' },
  { label: 'Consoles', category: 'Consoles' },
  { label: 'Controllers', category: 'Controllers' },
  { label: 'Peripherals', category: 'Peripherals' },
  { label: 'Gift Cards & Top-ups', category: 'Digital' },
  { label: 'Gaming Chairs', category: 'Gaming Chairs' },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { count } = useCart();
  const { user, loading, logout } = useAuth();

  const onProducts = location.pathname === '/products';
  const term = params.get('search') || '';
  const activeCategory = params.get('category') || '';
  const isStaff = user && (user.role === 'ADMIN' || user.role === 'STAFF');

  function handleChange(e) {
    const value = e.target.value;
    const next = new URLSearchParams(onProducts ? params : '');

    if (value.trim()) {
      next.set('search', value);
      // Clear category filter so search checks all products
      next.delete('category');
    } else {
      next.delete('search');
    }

    if (onProducts || value.trim()) {
      navigate(
        { pathname: '/products', search: next.toString() },
        { replace: onProducts }
      );
    }
  }

  return (
    <header className="navbar">
      <div className="topbar">Free delivery over 2,000 EGP · Cash on delivery available</div>

      <div className="navbar-inner">
        <Link to="/" className="logo">Game<span>Zone</span></Link>

        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search"
            placeholder="Search games, consoles, cards..."
            aria-label="Search"
            value={term}
            onChange={handleChange}
          />
        </form>

        <nav className="nav-actions">
          {!loading && (user ? (
            <>
              <span className="user-name">Hi, {user.fullName}</span>
              <NavLink to="/orders">My orders</NavLink>
              {isStaff && <NavLink to="/admin/orders">Admin</NavLink>}
              <button type="button" className="link-btn" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          ))}
          <NavLink to="/cart" className="cart-btn">
            🛒 Cart
            {count > 0 && <span className="cart-count">{count}</span>}
          </NavLink>
        </nav>
      </div>

      <nav className="menu-row" aria-label="Categories">
        <div className="menu-inner">
          {menu.map((m) => (
            <Link
              key={m.label}
              to={m.category ? `/products?category=${encodeURIComponent(m.category)}` : '/products'}
              className={onProducts && activeCategory === m.category && !term ? 'active' : ''}
            >
              {m.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}