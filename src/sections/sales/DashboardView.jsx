import SalesView from './SalesView'
import VisitorsView from './VisitorsView'
import SuggestionList from '../health/SuggestionList'
import { ordersCsv, waiting } from '../../utils/salesStats'
import { briefing } from '../../utils/insights'

function download(orders) {
  const url = URL.createObjectURL(new Blob([`\ufeff${ordersCsv(orders)}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'toynique-orders.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function DashboardView({ orders, products, openBugs, Link, now, onRefresh, visitors, ideas }) {
  const work = waiting(orders)
  const low = (products || []).filter(toy => Number.isSafeInteger(toy.remainingProduct) && toy.remainingProduct >= 0 && toy.remainingProduct <= 5).sort((a, b) => a.remainingProduct - b.remainingProduct)
  const unclear = (products || []).filter(toy => !Number.isSafeInteger(toy.remainingProduct) || toy.remainingProduct < 0).length
  const tiles = [
    ['Orders to accept', work.accept, '/dashboard/orders'],
    ['Ready to dispatch', work.dispatch, '/dashboard/orders'],
    ['On the way', work.deliver, '/dashboard/orders'],
    ['Toys low in stock', products ? low.length : '–', '/dashboard/inventory'],
    ['Website bugs', openBugs ?? '–', '/dashboard/health'],
  ]
  return (
    <div className="sd">
      <div className="sd-head">
        <h2>Needs your attention</h2>
        <div className="sd-range">{onRefresh && <button type="button" onClick={onRefresh}>Refresh</button>}<button type="button" onClick={() => download(orders)} disabled={!orders.length}>Download orders</button></div>
      </div>
      <section className="sd-panel sd-gap">
        <h3>Today’s briefing</h3>
        <ul className="sd-brief">{briefing({ orders, products }, now ?? Date.now()).map((line) => <li key={line}>{line}</li>)}</ul>
        <Link to="/dashboard/insights">See all insights</Link>
      </section>
      <div className="sd-todo">
        {tiles.map(([label, value, to]) => (
          <Link key={label} to={to} className={value > 0 ? 'on' : ''}><b>{value}</b><span>{label}</span></Link>
        ))}
      </div>
      {unclear > 0 && <p className="sd-note">{unclear} {unclear === 1 ? 'toy has' : 'toys have'} a missing or invalid stock count.</p>}
      {ideas?.length > 0 && (
        <div className="sd">
          <div className="sd-head"><h2>Suggested improvements</h2><Link className="sd-open" to="/dashboard/suggestions">See all {ideas.length}</Link></div>
          <SuggestionList items={ideas.slice(0, 3)} Link={Link} />
        </div>
      )}
      <VisitorsView visitors={visitors} />
      <SalesView orders={orders} now={now} />
      {low.length > 0 && (
        <section className="sd-panel">
          <h3>Running out</h3>
          <ul className="sd-list">
            {low.slice(0, 10).map(toy => <li key={toy._id}><div><span>{toy.productName}</span><b>{toy.remainingProduct ? `${toy.remainingProduct} left` : 'Sold out'}</b></div></li>)}
          </ul>
        </section>
      )}
    </div>
  )
}
