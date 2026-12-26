import { API_BASE_URL } from './apiConfig';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { firebaseApp } from './firebaseConfig';

// The token is issued and signed by the API. The browser only stores and
// forwards it; reading the claims below is for display, and the server
// re-verifies the signature on every download.
const KEY = 'cellnoor_entitlement';

export interface EntitlementClaims {
  sub: string;
  kind: 'paid' | 'admin';
  papers: string[];
  exp: number;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(KEY);
}

export function setToken(token: string) {
  if (typeof window !== 'undefined') localStorage.setItem(KEY, token);
}

export function clearToken() {
  if (typeof window !== 'undefined') localStorage.removeItem(KEY);
}

export function getClaims(): EntitlementClaims | null {
  const token = getToken();
  if (!token) return null;
  try {
    const body = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(body + '='.repeat((4 - (body.length % 4)) % 4))) as EntitlementClaims;
    return claims.exp * 1000 > Date.now() ? claims : null;
  } catch {
    return null;
  }
}

export function hasAccess(paperId: string): boolean {
  const claims = getClaims();
  return !!claims && (claims.papers.includes('*') || claims.papers.includes(paperId));
}

export function isAdminEntitlement(): boolean {
  return getClaims()?.kind === 'admin';
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function exchange(path: string, body: unknown): Promise<void> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.detail || 'Entitlement could not be verified.');
  }
  setToken(data.token);
}

/** Ask the server to confirm a Stripe/PayPal payment and issue an entitlement. */
export function redeemPayment(gateway: 'stripe' | 'paypal', reference: string, paperId: string) {
  return exchange('/api/v1/billing/verify-entitlement', { gateway, reference, paper_id: paperId });
}

/** Real admin sign-in: Google account via Firebase Auth, verified by the server against its allow-list. */
export async function adminSignIn(): Promise<void> {
  const auth = getAuth(firebaseApp);
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  const idToken = await result.user.getIdToken();
  try {
    await exchange('/api/v1/entitlement/admin', { id_token: idToken });
  } finally {
    await signOut(auth);
  }
}
