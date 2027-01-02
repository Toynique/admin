import '../sales/sales.css'
import { briefing, forecast, patterns, riskyOrders, stockForecast, toFollowUp } from '../../utils/insights'

const Panel = ({ title, note, children }) => (
  <section className="sd-panel sd-gap">
    <h3>{title}</h3>
    {note && <p className="sd-note">{note}</p>}
    {children}
  </section>
)

export default function InsightsView({ orders, products, Link, now }) {
  const at = now ?? Date.now()
  const next = forecast(orders, at)
  const risky = riskyOrders(orders)
  const follow = toFollowUp(orders, at)
  const stock = products && stockForecast(orders, products, at)
  const found = patterns(orders)
  return (
    <div className="sd">
      <Panel title="Today’s briefing">
        <ul className="sd-brief">{briefing({ orders, products }, at).map((line) => <li key={line}>{line}</li>)}</ul>
      </Panel>
      <Panel title="Next 7 days" note="An estimate from your last four weeks, giving recent weeks more weight.">
        {next ? <p className="sd-big">About ₹{Math.round(next.sales / 100).toLocaleString('en-IN')} from {next.orders} {next.orders === 1 ? 'order' : 'orders'}</p>
          : <p className="sd-none">Needs at least 10 orders over three weeks or more.</p>}
      </Panel>
      <Panel title="Check before packing" note="Cash on delivery orders with a warning sign. A call confirms most of them; it is not proof of a problem.">
        {risky.length === 0 && <p className="sd-none">No open cash order needs checking.</p>}
        <ul className="sd-list">
          {risky.slice(0, 10).map((item) => (
            <li key={item.id}><div className="sd-row"><span><Link to={`/dashboard/order/${item.id}`}>Order {item.id}</Link> · {item.name}</span><small>{item.reasons.join(' · ')}</small></div></li>
          ))}
        </ul>
      </Panel>
      <Panel title="Unfinished payments to follow up" note="Last 7 days. The message opens in WhatsApp for you to read and send.">
        {follow.length === 0 && <p className="sd-none">Nobody to follow up.</p>}
        <ul className="sd-list">
          {follow.slice(0, 10).map((item) => (
            <li key={item.id}><div className="sd-row">
              <span><Link to={`/dashboard/order/${item.id}`}>{item.name}</Link>{item.toys && ` · ${item.toys}`}</span>
              {item.whatsapp ? <a className="sd-open" href={item.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a> : <small>No phone number</small>}
            </div></li>
          ))}
        </ul>
      </Panel>
      <Panel title="Stock that will run out" note="At the pace of the last 30 days. The reorder figure covers about six weeks.">
        {!products && <p className="sd-none">Toys could not be loaded.</p>}
        {stock && stock.length === 0 && <p className="sd-none">No selling toy is close to running out.</p>}
        <ul className="sd-list">
          {(stock || []).map((item) => (
            <li key={item.name}><div className="sd-row">
              <span>{item.name}<small> · {item.left} left, about {item.perWeek} sold a week</small></span>
              <b>{item.left ? `${item.daysLeft} days` : 'Sold out'}{item.reorder > 0 && ` · reorder ${item.reorder}`}</b>
            </div></li>
          ))}
        </ul>
      </Panel>
      <Panel title="What your orders show">
        {found.length === 0 && <p className="sd-none">Patterns appear after about 20 orders.</p>}
        <ul className="sd-brief">{found.map((line) => <li key={line}>{line}</li>)}</ul>
      </Panel>
    </div>
  )
}
