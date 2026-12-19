const INTERVAL_MS = 10 * 60_000;
const TIMEOUT_MS = 30_000;

/**
 * L'offre gratuite de Render endort le service après 15 min sans requête entrante. Le serveur appelle donc
 * sa propre adresse publique (en passant par le proxy de Render, pas par localhost) pour rester éveillé.
 * Un ping externe ne suffit pas : une fois le service endormi, il reçoit la page d'attente de Render et ne le réveille pas.
 */
export function keepAwake(publicUrl: string, intervalMs = INTERVAL_MS): NodeJS.Timeout {
  const url = new URL('/api/health', publicUrl);
  const timer = setInterval(async () => {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      await res.body?.cancel();
      if (!res.ok) console.warn(`[stativo-api] keep-awake ping: HTTP ${res.status}`);
    } catch (err) {
      // Un ping raté n'est pas grave : le suivant part avant les 15 min d'inactivité ou peu après.
      console.warn('[stativo-api] keep-awake ping failed:', err instanceof Error ? err.message : err);
    }
  }, intervalMs);
  timer.unref();
  return timer;
}
