export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  return <span className={`status status-${key}`}>{key.replaceAll('_', ' ')}</span>;
}