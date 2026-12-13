"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import {
  readStoredSession,
  writeStoredSession,
  clearStoredSession,
  refreshAccessToken,
  isTokenExpiringSoon,
  onSessionChange,
} from "./session";

interface AuthUser {
  id: string;
  email: string;
  role: string;
  displayName: string;
}

export interface RegisterDetails {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (details: RegisterDetails) => Promise<void>;
  signOut: () => void;
  /** True while a sign-in request runs or the stored session is restored. */
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  signIn: async () => {},
  signUp: async () => {},
  signOut: () => {},
  isLoading: false,
  error: null,
});

interface AuthResponse {
  success?: boolean;
  message?: string;
  data?: {
    accessToken?: string;
    refreshToken?: string;
    user?: {
      id?: string;
      email?: string;
      role?: string;
      firstName?: string;
      lastName?: string;
    };
  };
}

/** Shared by sign-in and registration: both endpoints return tokens and a user. */
function readAuthResponse(json: AuthResponse, fallbackEmail: string) {
  const accessToken = json.data?.accessToken;
  if (!accessToken) {
    throw new Error(json.message || "The server did not return a session.");
  }
  const userData = (json.data?.user as Record<string, unknown>) || {};
  const user: AuthUser = {
    id: (userData.id as string) || "",
    email: (userData.email as string) || fallbackEmail,
    role: (userData.role as string) || "CUSTOMER",
    displayName:
      `${userData.firstName as string} ${userData.lastName as string}`.trim() ||
      fallbackEmail.split("@")[0],
  };
  return { accessToken, refreshToken: json.data?.refreshToken, user };
}

const NETWORK_ERROR = "Cannot reach the server. Check your connection and try again.";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore the session on mount so a page reload does not sign you out.
  useEffect(() => {
    const stored = readStoredSession();
    if (stored) {
      setToken(stored.token);
      setUser(stored.user);
    }
    setIsLoading(false);

    const unsubscribe = onSessionChange((session) => {
      setToken(session?.token ?? null);
      setUser(session?.user ?? null);
    });

    if (stored?.refreshToken && isTokenExpiringSoon(stored.token)) {
      void refreshAccessToken();
    }

    return unsubscribe;
  }, []);

  const applySession = useCallback(
    (json: AuthResponse, fallbackEmail: string) => {
      const { accessToken, refreshToken, user: nextUser } = readAuthResponse(json, fallbackEmail);
      setToken(accessToken);
      setUser(nextUser);
      writeStoredSession({ token: accessToken, refreshToken, user: nextUser });
    },
    []
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      setError(null);
      try {
        let res: Response;
        try {
          res = await fetch("/api/proxy?path=/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
        } catch {
          throw new Error(NETWORK_ERROR);
        }
        const json = (await res.json().catch(() => ({}))) as AuthResponse;
        if (!res.ok || json.success === false) {
          throw new Error(json.message || "Sign in failed.");
        }
        applySession(json, email);
      } catch (err) {
        const message = (err as Error).message || "Sign in failed.";
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [applySession]
  );

  const signUp = useCallback(
    async (details: RegisterDetails) => {
      setIsLoading(true);
      setError(null);
      try {
        let res: Response;
        try {
          res = await fetch("/api/proxy?path=/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(details),
          });
        } catch {
          throw new Error(NETWORK_ERROR);
        }
        const json = (await res.json().catch(() => ({}))) as AuthResponse;
        if (!res.ok || json.success === false) {
          throw new Error(json.message || "Could not create the account.");
        }
        applySession(json, details.email);
      } catch (err) {
        const message = (err as Error).message || "Could not create the account.";
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [applySession]
  );

  const signOut = useCallback(() => {
    // Tell the API so it can revoke the refresh token, then clear this device.
    const current = readStoredSession();
    if (current?.token) {
      void fetch("/api/proxy?path=/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${current.token}`,
        },
        // Revoke this device's refresh token only; other signed-in devices stay signed in.
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      }).catch(() => {
        // A failed revoke must not keep the user signed in on this device.
      });
    }
    setToken(null);
    setUser(null);
    setError(null);
    clearStoredSession();
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, signIn, signUp, signOut, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
