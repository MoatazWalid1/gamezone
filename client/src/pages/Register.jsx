import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { fieldErrorsFrom } from '../api/http.js';
import { validateRegister } from '../utils/authValidation.js';
import AuthField from '../components/AuthField.jsx';
import './Auth.css';

const EMPTY = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' };

export default function Register() {
  const { user, register } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // register() logs the new user in, which re-renders into this redirect.
  if (user) return <Navigate to="/" replace />;

  const errors = validateRegister(values);
  const errorFor = (field) => (touched[field] && errors[field]) || serverErrors[field];

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setTouched((t) => ({ ...t, [name]: true }));
    setServerErrors((s) => ({ ...s, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, true])));
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setFormError('');
    try {
      await register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined, // optional: leave it out when empty
        password: values.password,
      });
    } catch (err) {
      setFormError(err.message); // e.g. "An account with this email already exists"
      setServerErrors(fieldErrorsFrom(err));
      setSubmitting(false);
    }
  }

  return (
    <main className="container auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        {formError && <div className="auth-form-error" role="alert">{formError}</div>}

        <AuthField label="Full name" name="fullName" autoComplete="name"
          value={values.fullName} onChange={handleChange} error={errorFor('fullName')} />
        <AuthField label="Email" name="email" type="email" autoComplete="email"
          value={values.email} onChange={handleChange} error={errorFor('email')} />
        <AuthField label="Phone (optional)" name="phone" type="tel" autoComplete="tel" placeholder="01012345678"
          value={values.phone} onChange={handleChange} error={errorFor('phone')} />
        <AuthField label="Password" name="password" type="password" autoComplete="new-password"
          value={values.password} onChange={handleChange} error={errorFor('password')} />
        <AuthField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password"
          value={values.confirmPassword} onChange={handleChange} error={errorFor('confirmPassword')} />

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="muted auth-switch">
          Already have an account? <Link to="/login" className="link">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
