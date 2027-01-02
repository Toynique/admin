import '../sales/sales.css'
import AskBox from './AskBox'
import { briefing, delayed, forecast, patterns, reviewRequests, riskyOrders, stockForecast, toFollowUp, toyScores } from '../../utils/insights'

const Panel = ({ title, note, children }) => (
  <section className="sd-panel sd-gap">
    <h3>{title}</h3>
    {note && <p className="sd-note">{note}</p>}
    {children}
  </section>
)

export default function InsightsView({ orders, products, reviews, Link, now, question }) {
  const at = now ?? Date.now()
  const next = forecast(orders, at)
  const risky = riskyOrders(orders)
  const follow = toFollowUp(orders, at)
  const stock = products && stockForecast(orders, products, at)
  const found = patterns(orders)
  const late = delayed(orders, at)
  const ask = products && reviews && reviewRequests(orders, products, reviews, at)
  const scores = products && reviews && toyScores(orders, products, reviews, at)
  return (
    <div className="sd">
      <Panel title="Today’s briefing">
        <ul className="sd-brief">{briefing({ orders, products }, at).map((point) => <li key={point.text}>{point.text}</li>)}</ul>
      </Panel>
      <AskBox key={question || 'ask'} data={{ orders, products: products || [] }} now={at} question={question} />
      {late.length > 0 && (
        <Panel title="Delayed orders">
          <ul className="sd-list">
            {late.slice(0, 10).map((item) => (
              <li key={item.id}><div className="sd-row"><span><Link to={`/dashboard/order/${item.id}`}>Order {item.id}</Link> · {item.name}</span><b>{item.what} for {item.days} days</b></div></li>
            ))}
          </ul>
        </Panel>
      )}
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
      <Panel title="Ask for reviews" note="Delivered in the last 45 days, not reviewed yet. You read and send each message.">
        {!ask && <p className="sd-none">Reviews could not be loaded.</p>}
        {ask && ask.length === 0 && <p className="sd-none">Nobody to ask right now.</p>}
        <ul className="sd-list">
          {(ask || []).slice(0, 10).map((item) => (
            <li key={item.id}><div className="sd-row">
              <span><Link to={`/dashboard/order/${item.id}`}>{item.name}</Link> · {item.toys}</span>
              {item.whatsapp ? <a className="sd-open" href={item.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a> : <small>No phone number</small>}
            </div></li>
          ))}
        </ul>
      </Panel>
      {scores && (
        <Panel title="Every toy, and its next step" note="Sold in the last 30 days, with the 30 days before in brackets.">
          <ul className="sd-list">
            {scores.map((item) => (
              <li key={item.id}><div className="sd-row">
                <span><b>{item.name}</b><small> · sold {item.sold} ({item.before}){item.rating && ` · ★ ${item.rating}`}</small></span>
                <span className={item.rank === 1 ? 'sd-tag' : 'sd-do'}>{item.action}</span>
              </div></li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title="What your orders show">
        {found.length === 0 && <p className="sd-none">Patterns appear after about 20 orders.</p>}
        <ul className="sd-brief">{found.map((line) => <li key={line}>{line}</li>)}</ul>
      </Panel>
    </div>
  )
}
