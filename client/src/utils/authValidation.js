// Same rules as the backend Zod schemas (server/src/modules/auth/auth.schemas.js),
// so users see problems while typing instead of after submitting.
// Each function returns { fieldName: message } for the fields that are invalid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{7,15}$/;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ fullName, email, phone, password, confirmPassword }) {
  const errors = {};
  const name = fullName.trim();
  if (name.length < 2) errors.fullName = 'Full name must be at least 2 characters';
  else if (name.length > 100) errors.fullName = 'Full name must be at most 100 characters';

  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';

  if (phone.trim() && !PHONE_RE.test(phone.trim())) errors.phone = 'Phone must be 7–15 digits, optionally starting with +';

  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password.length > 72) errors.password = 'Password must be at most 72 characters';

  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}
