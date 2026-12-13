// Session persistence and access-token refresh.
// The access token lives for 15 minutes; pages that need it (orders, designs,
// account) would otherwise fail with "Invalid token." until the user signs in
// again. The refresh token lasts 7 days, so we swap it for a new access token
// transparently.

export const SESSION_KEY = "spized.session";

export interface SessionUser {
  id: string;
  email: string;
  role: string;
  displayName: string;
}

export interface StoredSession {
  token: string;
  refreshToken?: string;
  user: SessionUser;
}

type Listener = (session: StoredSession | null) => void;

let listeners: Listener[] = [];

export function onSessionChange(listener: Listener): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function notify(session: StoredSession | null) {
  for (const listener of listeners) {
    listener(session);
  }
}

export function readStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed?.token || !parsed?.user?.email) return null;
    return {
      token: parsed.token,
      refreshToken: parsed.refreshToken,
      user: parsed.user as SessionUser,
    };
  } catch {
    return null;
  }
}

export function writeStoredSession(session: StoredSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Private mode or a full quota: the session simply stays in memory.
  }
  notify(session);
}

export function clearStoredSession() {
  writeStoredSession(null);
}

/** True when the JWT expires within `skewSeconds` (or has no readable expiry). */
export function isTokenExpiringSoon(token: string, skewSeconds = 30): boolean {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (!payload?.exp) return false;
    return payload.exp * 1000 - Date.now() < skewSeconds * 1000;
  } catch {
    return true;
  }
}

let inflightRefresh: Promise<string | null> | null = null;

/**
 * Exchanges the stored refresh token for a new access token.
 * Concurrent callers share one request. Returns null when the session is gone.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (inflightRefresh) return inflightRefresh;

  const session = readStoredSession();
  if (!session?.refreshToken) return Promise.resolve(null);

  const attempt = (async () => {
    try {
      const res = await fetch("/api/proxy?path=/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        data?: { accessToken?: string; refreshToken?: string };
      };
      const accessToken = json.data?.accessToken;
      if (!res.ok || json.success === false || !accessToken) {
        // Refresh tokens are single-use. If another tab already rotated this one, it has
        // stored a newer session: use that instead of signing the user out.
        const latest = readStoredSession();
        if (latest?.refreshToken && latest.refreshToken !== session.refreshToken && latest.token) {
          return latest.token;
        }
        // The refresh token itself is no longer valid: the user must sign in again.
        clearStoredSession();
        return null;
      }
      writeStoredSession({
        ...session,
        token: accessToken,
        refreshToken: json.data?.refreshToken ?? session.refreshToken,
      });
      return accessToken;
    } catch {
      return null;
    }
  })();

  inflightRefresh = attempt;
  attempt.finally(() => {
    if (inflightRefresh === attempt) inflightRefresh = null;
  });
  return attempt;
}
