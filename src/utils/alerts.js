// Turning phone and computer alerts on for this device.
const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export const alertsSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const needsHomeScreen = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.navigator.standalone;

export async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return registration ? registration.pushManager.getSubscription() : null;
}

export async function turnOnAlerts(publicKey) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.');
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  return await registration.pushManager.getSubscription() ||
    registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) });
}
