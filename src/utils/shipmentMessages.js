const states = ['submitted', 'pending', 'failed', 'skipped']
const describe = value => states.includes(value) ? value : 'unconfirmed'

export function shipmentText(channels) {
  return `Email ${describe(channels.email)}. WhatsApp ${describe(channels.whatsapp)}. Do not repeat dispatch.`
}

export function currentChannels(log) {
  return { email: log?.email?.state, whatsapp: log?.whatsapp?.state }
}

export function watchShipment(id, startedAt, initial, read, update) {
  let timer
  let stopped = false
  let attempts = 0
  let latest = initial
  const controller = new AbortController()
  const pending = channels => channels.email === 'pending' || channels.whatsapp === 'pending'
  const check = async () => {
    if (stopped) return
    attempts += 1
    try {
      const order = await read(id, controller.signal)
      const log = order?.dispatchNotifications
      if (stopped || order?._id !== id || log?.startedAt !== startedAt) return
      const next = currentChannels(log)
      const merged = {
        email: latest.email === 'pending' ? next.email : latest.email,
        whatsapp: latest.whatsapp === 'pending' ? next.whatsapp : latest.whatsapp,
      }
      latest = merged
      update(merged)
      if (!pending(merged)) return
    } catch (error) {
      if (stopped || [401, 403, 404].includes(error.response?.status)) return
    }
    if (!stopped && attempts < 10) timer = setTimeout(check, 3000)
  }
  if (startedAt && pending(initial)) timer = setTimeout(check, 2000)
  return () => {
    stopped = true
    clearTimeout(timer)
    controller.abort()
  }
}
