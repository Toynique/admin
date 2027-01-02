import './sales.css'

const label = day => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function VisitorsView({ visitors }) {
  if (!visitors) {
    return (
      <div className="sd">
        <div className="sd-head"><h2>Visitors</h2></div>
        <section className="sd-panel"><p className="sd-none">Visitor counting starts after the next server update.</p></section>
      </div>
    )
  }
  const top = Math.max(1, ...visitors.days.map(item => item.visitors))
  return (
    <div className="sd">
      <div className="sd-head"><h2>Visitors</h2></div>
      <div className="sd-visit">
        <div className="sd-card sd-live"><span><i aria-hidden="true" />On the website now</span><b>{visitors.live}</b><small>Updates every 20 seconds</small></div>
        <div className="sd-card"><span>Unique visitors today</span><b>{visitors.today}</b><small>Each browser counted once</small></div>
        <section className="sd-panel">
          <h3>Unique visitors, last 14 days</h3>
          <div className="sd-bars sd-short">
            {visitors.days.map(item => (
              <button type="button" key={item.day} title={`${label(item.day)}: ${item.visitors}`} aria-label={`${label(item.day)}: ${item.visitors} visitors`}>
                <i style={{ height: `${(item.visitors / top) * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="sd-axis"><span>{label(visitors.days[0].day)}</span><span>Highest {top}</span><span>{label(visitors.days[visitors.days.length - 1].day)}</span></div>
        </section>
      </div>
    </div>
  )
}
