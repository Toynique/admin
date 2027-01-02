import './sales.css'

// Greets by the time of day in India and lays out what to do next.
export default function Hero({ points, now, Link, children }) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now))
  let greeting = 'Good evening'
  if (hour < 17) greeting = 'Good afternoon'
  if (hour < 12) greeting = 'Good morning'
  const today = new Date(now).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })
  return (
    <section className="sd-hero">
      <header>
        <div><h2>{greeting}</h2><p>{today}. Here is what needs you.</p></div>
        <div className="sd-range">{children}</div>
      </header>
      <div className="sd-points">
        {points.map((point) => (
          <Link key={point.text} to={point.to} className={`sd-point ${point.tone}`}><span>{point.text}</span><b>{point.cta}</b></Link>
        ))}
      </div>
    </section>
  )
}
