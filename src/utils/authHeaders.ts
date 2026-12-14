import { ADMIN_EMAIL, auth } from '../firebase';

export async function getAuthHeaders(
  extra: Record<string, string> = {}
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extra };

  const currentUser = auth.currentUser;
  if (currentUser && currentUser.emailVerified && currentUser.email === ADMIN_EMAIL) {
    try {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
        return headers;
      }
    } catch {
      // fall through to staff token if Firebase token lookup fails
    }
  }

  try {
    const staffToken =
      typeof window !== 'undefined' ? localStorage.getItem('alamivo_staff_token') : null;
    if (staffToken) {
      headers.Authorization = `Bearer ${staffToken}`;
      return headers;
    }
  } catch {
    // ignore storage access issues
  }

  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
    } catch {
      // ignore
    }
  }

  return headers;
}

export async function authFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const incomingHeaders =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
      ? Object.fromEntries(init.headers)
      : ((init.headers as Record<string, string> | undefined) || {});
  const headers = await getAuthHeaders(incomingHeaders);
  return fetch(input, { ...init, headers });
}
