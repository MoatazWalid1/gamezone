import { Link, useSearchParams } from 'react-router-dom';

export default function OrderSuccess() {
  const [params] = useSearchParams();
  const number = params.get('number');

  return (
    <main className="container">
      <h1>Thank you! 🎉</h1>
      <p style={{ margin: '8px 0 16px' }}>
        Your order{number ? <> <strong>#{number}</strong></> : ''} was placed. We'll update you when it ships.
      </p>
      <Link to="/products" className="btn">Continue shopping</Link>
    </main>
  );
}