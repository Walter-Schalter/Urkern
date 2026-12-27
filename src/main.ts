import './ui/style.css';
import { App } from './app';

const app = new App();
void app.boot();
// Lesezugriff für den Test-Bot
(window as unknown as { __urkern: App }).__urkern = app;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      // Neue Version: still laden, beim nächsten Öffnen aktiv. Spielstand bleibt unberührt.
      const ready = (): void => { if (reg.waiting && navigator.serviceWorker.controller) app.hud.tip('Neue Version geladen', 'Sie ist beim nächsten Start da.'); };
      reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', ready));
      if (reg.waiting && navigator.serviceWorker.controller && performance.now() < 8000) {
        await app.save(); navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting.postMessage('jetzt');
      }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void reg.update().catch(() => undefined); });
    } catch { /* offline oder gesperrt: Spiel läuft trotzdem */ }
  });
}
