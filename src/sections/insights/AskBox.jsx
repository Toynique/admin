import { useState } from 'react'
import { matchQuestion, QUESTIONS } from '../../utils/ask'

export default function AskBox({ data, now, question }) {
  const [typed, setTyped] = useState('')
  const [reply, setReply] = useState(() => {
    const found = QUESTIONS.find((item) => item.id === question)
    return found ? { ask: found.ask, text: found.answer(data, now) } : null
  })
  const show = (item) => setReply(item ? { ask: item.ask, text: item.answer(data, now) } : { ask: typed, text: 'I can only answer the questions shown here. Try words like best, slow, month, customers, city, cash or coupon.' })
  return (
    <section className="sd-panel sd-gap">
      <h3>Ask your shop</h3>
      <form className="sd-ask" onSubmit={(event) => { event.preventDefault(); if (typed.trim()) show(matchQuestion(typed)) }}>
        <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Type a question" aria-label="Type a question" />
        <button type="submit" className="sd-open">Answer</button>
      </form>
      <div className="sd-chips">{QUESTIONS.map((item) => <button type="button" key={item.id} onClick={() => show(item)}>{item.ask}</button>)}</div>
      {reply && <div className="sd-reply" role="status"><small>{reply.ask}</small><p>{reply.text}</p></div>}
    </section>
  )
}
