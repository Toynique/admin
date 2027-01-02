// Invoicing and shipping stay locked while the customer can still cancel (24 hours from ordering).
// The server enforces this; here it only decides what the buttons say.
const WINDOW_MS = 24 * 60 * 60 * 1000;

export function lockedUntil(order, now = Date.now()) {
  const opens = new Date(order?.createdAt ?? NaN).getTime() + WINDOW_MS;
  return opens >= now ? new Date(opens) : null;
}

export const unlockLabel = opens => `Unlocks ${opens.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })}`;
