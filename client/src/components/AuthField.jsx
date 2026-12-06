// One labelled input with its error message, shared by the Login and Register pages.
// id/htmlFor link the label to the input so screen readers announce the field name.
export default function AuthField({ label, name, error, ...inputProps }) {
  const inputId = `auth-${name}`;
  const errorId = `${inputId}-error`;
  return (
    <div className="auth-field">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        <small id={errorId} className="auth-field-error">
          {error}
        </small>
      )}
    </div>
  );
}
