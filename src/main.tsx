import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // Clear any previously registered Service Worker & caches in dev preview
    // so live edits are never shadowed by stale cached modules.
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      const hadActive = registrations.length > 0;
      Promise.all(registrations.map((reg) => reg.unregister())).then(() => {
        if ('caches' in window) {
          caches.keys().then((keys) => {
            const stale = keys.filter((k) => k.startsWith('chromanote-'));
            Promise.all(stale.map((k) => caches.delete(k))).then(() => {
              if (hadActive && stale.length > 0) {
                window.location.reload();
              }
            });
          });
        }
      });
    }).catch(() => undefined);
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((registration) => {
          registration.update().catch(() => undefined);
        })
        .catch(() => {
          // Service worker registration skipped in restricted preview contexts
        });
    });

    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || !hadController) return;
      refreshing = true;
      window.location.reload();
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
