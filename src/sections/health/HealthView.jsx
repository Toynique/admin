import { useState } from 'react'
import '../sales/sales.css'

const KIND = { crash: 'Page error', request: 'Request failed', image: 'Missing picture', server: 'Server error' }
const when = value => new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function HealthView({ reports, onStatus, busy }) {
  const [show, setShow] = useState('open')
  const open = reports.filter(item => item.status === 'open')
  const list = show === 'open' ? open : reports.filter(item => item.status === 'fixed')
  const day = Date.now() - 86400000
  return (
    <div className="sd">
      <div className="sd-head">
        <h2>Site health</h2>
        <div className="sd-range" role="group" aria-label="Which bugs">
          <button type="button" aria-pressed={show === 'open'} onClick={() => setShow('open')}>Open ({open.length})</button>
          <button type="button" aria-pressed={show === 'fixed'} onClick={() => setShow('fixed')}>Fixed ({reports.length - open.length})</button>
        </div>
      </div>
      <div className="sd-cards">
        <div className="sd-card"><span>Open bugs</span><b>{open.length}</b></div>
        <div className="sd-card"><span>Seen in the last 24 hours</span><b>{open.filter(item => new Date(item.lastSeen) >= day).length}</b></div>
        <div className="sd-card"><span>Times they happened</span><b>{open.reduce((sum, item) => sum + item.count, 0)}</b></div>
        <div className="sd-card"><span>Server errors</span><b>{open.filter(item => item.kind === 'server').length}</b></div>
      </div>
      {list.length === 0 ? <section className="sd-panel"><p className="sd-none">{show === 'open' ? 'No open bugs recorded.' : 'Nothing marked fixed yet.'}</p></section> : list.map(item => (
        <section className="sd-panel sd-bug" key={item._id}>
          <div>
            <span className={`sd-tag ${item.kind}`}>{KIND[item.kind] || item.kind}</span>
            <h3>{item.message}</h3>
            <p className="sd-note">Page {item.page}{item.devices?.length ? ` · ${item.devices.join(', ')}` : ''}</p>
            <p className="sd-note">First {when(item.firstSeen)} · Last {when(item.lastSeen)}</p>
          </div>
          <div className="sd-bugside">
            <b>{item.count}×</b>
            <div className="sd-range"><button type="button" disabled={busy} onClick={() => onStatus(item, item.status === 'open' ? 'fixed' : 'open')}>{item.status === 'open' ? 'Mark fixed' : 'Reopen'}</button></div>
          </div>
        </section>
      ))}
    </div>
  )
}
