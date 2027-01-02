import '../sales/sales.css'

const LABEL = { high: 'Do first', medium: 'Worth doing', low: 'When you can' }

export default function SuggestionList({ items, Link }) {
  if (!items.length) return <section className="sd-panel"><p className="sd-none">Nothing to suggest right now.</p></section>
  return items.map(item => (
    <section className="sd-panel sd-bug" key={`${item.area}-${item.title}`}>
      <div>
        <span className={`sd-tag ${item.level}`}>{LABEL[item.level]}</span> <small className="sd-note">{item.area}</small>
        <h3>{item.title}</h3>
        <p className="sd-note">{item.why}</p>
      </div>
      <div className="sd-bugside"><Link className="sd-open" to={item.to}>Open</Link></div>
    </section>
  ))
}
