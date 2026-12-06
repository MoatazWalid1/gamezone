import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { fieldErrorsFrom } from '../api/http.js';
import { validateLogin } from '../utils/authValidation.js';
import AuthField from '../components/AuthField.jsx';
import './Auth.css';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/'; // page that sent the user here, if any

  const [values, setValues] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({}); // only show a field's error after the user has used it
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Logged in (already, or just now): go back to where the user came from.
  if (user) return <Navigate to={from} replace />;

  const errors = validateLogin(values); // re-checked on every keystroke
  const errorFor = (field) => (touched[field] && errors[field]) || serverErrors[field];

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setTouched((t) => ({ ...t, [name]: true }));
    setServerErrors((s) => ({ ...s, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setFormError('');
    try {
      await login(values.email.trim(), values.password); // success re-renders into <Navigate>
    } catch (err) {
      setFormError(err.message); // e.g. "Invalid email or password", "Too many attempts..."
      setServerErrors(fieldErrorsFrom(err));
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Sign in</h1>
        {formError && <div className="auth-form-error" role="alert">{formError}</div>}

        <AuthField label="Email" name="email" type="email" autoComplete="email"
          value={values.email} onChange={handleChange} error={errorFor('email')} />
        <AuthField label="Password" name="password" type="password" autoComplete="current-password"
          value={values.password} onChange={handleChange} error={errorFor('password')} />

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted auth-switch">
          New to GameZone? <Link to="/register" className="link">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
