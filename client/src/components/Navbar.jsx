import { NavLink, Link } from 'react-router-dom';
import { useCart } from '../context/useCart.js';

export default function Navbar() {
  const { count } = useCart();
  return (
    <header className="navbar">
      <nav className="navbar-inner">
        <Link to="/" className="logo">GameZone</Link>
        <NavLink to="/">Home</NavLink>
        <NavLink to="/products">Products</NavLink>
        <NavLink to="/cart">Cart{count > 0 ? ` (${count})` : ''}</NavLink>
        <NavLink to="/login">Login</NavLink>
      </nav>
    </header>
  );
}