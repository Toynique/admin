import { useState } from 'react'
import { salesStats } from '../../utils/salesStats.js'
import './sales.css'

const rupees = paise => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100)
const date = key => new Date(`${key}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const period = bar => (bar.from === bar.to ? date(bar.from) : `${date(bar.from)} to ${date(bar.to)}`)
const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All time']]

function Change({ now, before, days }) {
  if (before === null) return null
  if (!before) return <small>{now ? `Nothing in the ${days} days before` : `Same as the ${days} days before`}</small>
  const change = Math.round(((now - before) / before) * 100)
  return <small className={change > 0 ? 'up' : change < 0 ? 'down' : ''}>{change > 0 ? '▲' : change < 0 ? '▼' : ''} {Math.abs(change)}% vs the {days} days before</small>
}

function Ranked({ title, rows, unit = '', limit = 6 }) {
  const top = rows.slice(0, limit)
  const most = top[0]?.value || 1
  return (
    <section className="sd-panel">
      <h3>{title}</h3>
      {top.length === 0 ? <p className="sd-none">Nothing in this period.</p> : (
        <ul className="sd-list">
          {top.map(row => (
            <li key={row.label}>
              <div><span>{row.label}</span><b>{row.value}{unit}</b></div>
              <div className="sd-track"><i style={{ width: `${(row.value / most) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function SalesView({ orders, now }) {
  const [days, setDays] = useState(30)
  const [picked, setPicked] = useState(null)
  const stats = salesStats(orders, days, now)
  const most = Math.max(1, ...stats.trend.map(bar => bar.sales))
  const bar = stats.trend[picked] || [...stats.trend].reverse().find(item => item.orders) || stats.trend[stats.trend.length - 1]
  const cards = [
    ['Sales', rupees(stats.now.sales), 'sales'],
    ['Orders', stats.now.orders, 'orders'],
    ['Average order', rupees(stats.now.average), 'average'],
    ['Toys sold', stats.now.toys, 'toys'],
  ]
  return (
    <div className="sd">
      <div className="sd-head">
        <h2>Sales</h2>
        <div className="sd-range" role="group" aria-label="Period">
          {RANGES.map(([value, label]) => <button type="button" key={value} aria-pressed={days === value} onClick={() => { setDays(value); setPicked(null) }}>{label}</button>)}
        </div>
      </div>
      <div className="sd-cards">
        {cards.map(([label, value, key]) => (
          <div className="sd-card" key={key}><span>{label}</span><b>{value}</b><Change now={stats.now[key]} before={stats.before ? stats.before[key] : null} days={days} /></div>
        ))}
      </div>
      <section className="sd-panel">
        <h3>Sales over time</h3>
        <div className="sd-bars">
          {stats.trend.map((item, i) => (
            <button type="button" key={item.from} aria-pressed={item === bar} aria-label={`${period(item)}: ${rupees(item.sales)}, ${item.orders} orders`}
              title={`${period(item)}: ${rupees(item.sales)}`} onClick={() => setPicked(i)} onMouseEnter={() => setPicked(i)}>
              <i style={{ height: item.sales ? `${Math.max(3, (item.sales / most) * 100)}%` : '0' }} />
            </button>
          ))}
        </div>
        <div className="sd-axis"><span>{date(stats.trend[0].from)}</span><span>Highest bar {rupees(most === 1 ? 0 : most)}</span><span>{date(stats.trend[stats.trend.length - 1].to)}</span></div>
        <p className="sd-pick"><b>{period(bar)}:</b> {rupees(bar.sales)} from {bar.orders} {bar.orders === 1 ? 'order' : 'orders'}</p>
      </section>
      <div className="sd-grid">
        <Ranked title="Best-selling toys" rows={stats.toys} limit={10} />
        <Ranked title="Order status" rows={stats.status} limit={7} />
        <Ranked title="How customers pay" rows={stats.payment} unit=" orders" />
        <Ranked title="Top states" rows={stats.states} unit=" orders" />
        <Ranked title="Top cities" rows={stats.cities} unit=" orders" />
        <section className="sd-panel">
          <h3>Customers and lost orders</h3>
          <ul className="sd-list">
            <li><div><span>Customers who bought</span><b>{stats.customers}</b></div></li>
            <li><div><span>Bought more than once</span><b>{stats.repeat}</b></div></li>
            <li><div><span>Cancelled or rejected</span><b>{stats.cancelled}</b></div></li>
            <li><div><span>Online payment not completed</span><b>{stats.abandoned}</b></div></li>
            <li><div><span>Coupon discounts given</span><b>{rupees(stats.couponDiscount)}</b></div></li>
          </ul>
        </section>
      </div>
      <p className="sd-note">Sales are order totals, leaving out cancelled orders and unpaid online orders. Cash on delivery orders count before the cash is collected. Test orders are included.
        {stats.unpriced > 0 && ` ${stats.unpriced} older order(s) have no readable amount and are left out of the money figures.`}</p>
    </div>
  )
}
