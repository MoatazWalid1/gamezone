import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';

export default function App() {
  return (
    <>
      <nav style={{ padding: 16, display: 'flex', gap: 16 }}>
        <Link to="/">GameZone</Link>
        <Link to="/products">Products</Link>
        <Link to="/cart">Cart</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </>
  );
}