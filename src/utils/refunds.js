import axios from 'axios';
import { Url } from '../url/url';

const amountOf = (order) => `₹${((order.refund?.amountPaise || 0) / 100).toLocaleString('en-IN')}`;

// Shown in every confirmation so the money cannot quietly go to the wrong person.
const who = (order) => `Order #${order._id}\nCustomer: ${order.address?.receiver || '—'}, ${order.address?.primaryNumber || 'no phone'}\nRefund: ${amountOf(order)}${order.razorpayPaymentId ? `\nPaid by Razorpay payment ${order.razorpayPaymentId}` : ''}\n\n`;

// Each returns true when something was sent, so the caller can reload.
export async function sendRefund(order, to) {
  const amount = amountOf(order);
  let note = '';
  if (to === 'credits') {
    note = window.prompt(`${who(order)}Give this as Toynique Credits only if the customer asked for it. Credits cannot be withdrawn as cash. How did they ask? (for example: email of 2 January)`);
    if (!note?.trim()) return false;
  } else if (!window.confirm(`${who(order)}Send it back to the payment it came from? This cannot be undone.`)) return false;
  try {
    const res = await axios.post(`${Url}/api/credits/send-refund`, { orderId: Number(order._id), to, note }, { timeout: 30000 });
    if (res.data.started === false) window.alert(`The automatic refund failed. Refund ${amount} by hand, then mark it as sent.`);
  } catch (error) {
    window.alert(error.response?.data?.message || 'This could not be confirmed. Reload before trying again.');
  }
  return true;
}

export async function markRefundSent(order) {
  const reference = window.prompt(`${who(order)}Check the UPI ID or account name before sending. Then enter the reference. For an online payment it must be the Razorpay refund ID (rfnd_…), which is checked with Razorpay. Otherwise the UPI or bank reference. The customer will be emailed.`);
  if (!reference?.trim()) return false;
  try {
    await axios.post(`${Url}/api/credits/mark-paid`, { orderId: Number(order._id), reference }, { timeout: 30000 });
  } catch (error) {
    window.alert(error.response?.data?.message || 'This could not be saved. Please try again.');
  }
  return true;
}

// The customer has 48 hours to choose. After that the shop records what they confirmed.
export const choiceOverdue = order => order.refund?.status === 'awaiting_choice' && Date.now() - new Date(order.refund.at).getTime() >= 48 * 60 * 60 * 1000;

export async function recordChoice(order, choice) {
  let upi = '';
  if (choice === 'bank') {
    upi = window.prompt(`${who(order)}UPI ID the customer gave you (name@bank):`);
    if (!upi?.trim()) return false;
  }
  const note = window.prompt(`${who(order)}${choice === 'credits' ? 'Toynique Credits cannot be withdrawn as cash. ' : ''}How did the customer confirm this? (for example: email of 4 January)`);
  if (!note?.trim()) return false;
  try {
    await axios.post(`${Url}/api/credits/record-choice`, { orderId: Number(order._id), choice, upi, note }, { timeout: 30000 });
  } catch (error) {
    window.alert(error.response?.data?.message || 'This could not be confirmed. Reload before trying again.');
  }
  return true;
}
