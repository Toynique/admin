import './pages.css';

const plain = (html) => String(html || '').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// A quick look at whether a toy page gives buyers enough to decide. It never blocks saving.
export default function ListingCheck({ toy }) {
  const checks = [
    ['At least 3 photos', (toy?.images?.length || 0) >= 3],
    ['Description of 120 characters or more', plain(toy?.description).length >= 120],
    ['Main photo described (alt tag)', Boolean(plain(toy?.altTag))],
    ['Short description filled in', Boolean(plain(toy?.shortDescription))],
    ['Care or specification details', Boolean(plain(toy?.specification) || plain(toy?.otherInfo))],
  ];
  return (
    <div className="tq-check">
      <b>Toy page check: {checks.filter(([, ok]) => ok).length} of {checks.length}</b>
      <ul>{checks.map(([label, ok]) => <li key={label} className={ok ? 'ok' : 'no'}>{ok ? '✓' : '○'} {label}</li>)}</ul>
    </div>
  );
}
