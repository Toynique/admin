import './pages.css';

export default function PageHead({ title, note, children }) {
  return (
    <div className="tq-head">
      <div><h1>{title}</h1>{note && <p>{note}</p>}</div>
      {children && <div className="tq-actions">{children}</div>}
    </div>
  );
}
