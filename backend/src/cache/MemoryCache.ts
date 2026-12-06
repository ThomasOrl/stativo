interface Entry<T> {
  value: T;
  storedAt: number;
  expiresAt: number;
}

export interface Cached<T> {
  value: T;
  /** Moment où la valeur a été récupérée auprès du fournisseur. */
  fetchedAt: Date;
  /** La valeur a expiré et un rechargement tourne en arrière-plan (mode `staleWhileRevalidateMs`). */
  refreshing?: boolean;
}

export interface LoadOptions {
  /**
   * Pendant combien de temps, après expiration, on peut encore servir la valeur tout de suite
   * pendant qu'on la recharge en arrière-plan. Réservé aux calculs lents (dizaines d'appels au fournisseur).
   */
  staleWhileRevalidateMs?: number;
}

/**
 * Petit cache mémoire avec durée de vie, qui déduplique les requêtes en vol :
 * plusieurs demandes simultanées pour la même ressource ne sollicitent le
 * fournisseur qu'une seule fois. Si un rafraîchissement échoue, on sert la
 * dernière valeur connue (au plus `staleForMs`) avec sa date de récupération
 * d'origine, pour que l'interface affiche son âge réel.
 * À remplacer par Redis le jour où le backend tourne sur plusieurs instances.
 */
export class MemoryCache {
  private readonly entries = new Map<string, Entry<unknown>>();
  private readonly inflight = new Map<string, Promise<Cached<unknown>>>();

  constructor(
    private readonly maxEntries = 2000,
    private readonly staleForMs = 24 * 60 * 60 * 1000,
  ) {}

  async getOrLoad<T>(key: string, ttlMs: number | ((value: T) => number), load: () => Promise<T>, options: LoadOptions = {}): Promise<Cached<T>> {
    const now = Date.now();
    const hit = this.entries.get(key) as Entry<T> | undefined;
    if (hit && hit.expiresAt > now) return { value: hit.value, fetchedAt: new Date(hit.storedAt) };

    // Valeur expirée mais encore utilisable : on la sert tout de suite et on recharge sans faire attendre.
    const swr = options.staleWhileRevalidateMs ?? 0;
    if (hit && now - hit.expiresAt < swr) {
      // L'échec d'un rechargement en arrière-plan n'a personne à prévenir : la prochaine demande réessaiera.
      this.load(key, ttlMs, load, hit).catch(() => {});
      return { value: hit.value, fetchedAt: new Date(hit.storedAt), refreshing: true };
    }

    return this.load(key, ttlMs, load, hit);
  }

  private load<T>(key: string, ttlMs: number | ((value: T) => number), load: () => Promise<T>, hit: Entry<T> | undefined): Promise<Cached<T>> {
    // Une requête identique est déjà en route : on attend sa réponse au lieu d'en lancer une deuxième.
    const pending = this.inflight.get(key) as Promise<Cached<T>> | undefined;
    if (pending) return pending;

    const promise = load()
      .then((value) => {
        const storedAt = Date.now();
        const ttl = typeof ttlMs === 'function' ? ttlMs(value) : ttlMs;
        this.set(key, { value, storedAt, expiresAt: storedAt + ttl });
        return { value, fetchedAt: new Date(storedAt) };
      })
      .catch((err: unknown) => {
        // Le fournisseur a échoué : une valeur un peu ancienne vaut mieux qu'une page d'erreur.
        if (hit && Date.now() - hit.storedAt < this.staleForMs) return { value: hit.value, fetchedAt: new Date(hit.storedAt) };
        throw err;
      })
      .finally(() => this.inflight.delete(key));
    this.inflight.set(key, promise);
    return promise;
  }

  private set(key: string, entry: Entry<unknown>) {
    this.entries.delete(key);
    // Une Map garde l'ordre d'insertion : la première clé est la plus ancienne, on l'évince.
    if (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, entry);
  }

  clear() {
    this.entries.clear();
  }
}
