"use client";

export interface Me {
  participantId: string;
  participantToken: string;
  name: string;
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, just forgets.
  }
}

/** Keep each app's existing keys so returning users retain their identity. */
export function createLocalIdentity(namespace: string) {
  const meKey = (slug: string) => `${namespace}:me:${slug}`;
  const adminKey = (slug: string) => `${namespace}:admin:${slug}`;
  const nameKey = `${namespace}:name`;

  return {
    loadMe: (slug: string) => read<Me>(meKey(slug)),
    saveMe: (slug: string, me: Me) => {
      write(meKey(slug), me);
      write(nameKey, me.name);
    },
    clearMe: (slug: string) => {
      try { localStorage.removeItem(meKey(slug)); } catch { /* Storage may be unavailable. */ }
    },
    loadLastName: () => read<string>(nameKey) ?? "",
    loadAdminToken: (slug: string) => read<string>(adminKey(slug)),
    saveAdminToken: (slug: string, token: string) => write(adminKey(slug), token),
  };
}
