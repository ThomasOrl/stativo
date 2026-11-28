import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';
import helmet from 'helmet';

/** Le build du frontend, produit par `npm run build`. */
const DIST = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

/**
 * Empreintes des scripts en ligne de index.html (le thème appliqué avant le premier rendu).
 * Les autoriser une à une évite d'ouvrir la porte à n'importe quel script en ligne.
 */
function inlineScriptHashes(html: string): string[] {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    (m) =>
      `'sha256-${createHash('sha256')
        .update(m[1] ?? '')
        .digest('base64')}'`,
  );
}

/**
 * Politique de sécurité : tout vient de Stativo, sauf les écussons et photos, servis par
 * les CDN de la source de données (d'où `https:` pour les images).
 */
export function securityHeaders(scriptHashes: string[] = []) {
  return helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", ...scriptHashes],
        'img-src': ["'self'", 'data:', 'https:'],
        'connect-src': ["'self'"],
        // Render sert déjà tout en HTTPS ; forcer la mise à niveau casserait l'essai en local (http).
        'upgrade-insecure-requests': null,
      },
    },
  });
}

/**
 * En production, le même serveur sert l'API et l'interface : une seule adresse à installer
 * sur l'écran d'accueil. Sans build (en dev, Vite s'en charge), on ne fait rien.
 */
export function frontendBuild(): { hashes: string[]; mount: (app: Express) => void } | null {
  const indexPath = `${DIST}/index.html`;
  if (!existsSync(indexPath)) return null;
  const html = readFileSync(indexPath, 'utf8');

  return {
    hashes: inlineScriptHashes(html),
    mount(app) {
      // Les fichiers de /assets ont une empreinte dans leur nom : on peut les garder un an.
      app.use('/assets', express.static(`${DIST}/assets`, { immutable: true, maxAge: '1y' }));
      // Un ancien fichier disparu après un déploiement : un vrai 404, jamais la page HTML à sa place.
      app.use('/assets', (_req, res) => {
        res.status(404).end();
      });
      // index.html et le manifeste doivent toujours être revalidés, sinon une mise à jour tarderait à arriver.
      app.use(express.static(DIST, { index: false, maxAge: 0 }));
      // Toute autre route GET hors API est une page de l'app : le routeur côté client prend le relais.
      app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.type('html').send(html);
      });
    },
  };
}
