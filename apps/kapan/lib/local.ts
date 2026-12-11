"use client";

/**
 * Per-device identity, kept in localStorage. There are no accounts: holding
 * the token is what lets this browser edit its own answers or admin a room.
 */

export interface Me {
  participantId: string;
  participantToken: string;
  name: string;
}

const meKey = (slug: string) => `kapan:me:${slug}`;
const adminKey = (slug: string) => `kapan:admin:${slug}`;
const NAME_KEY = "kapan:name";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, just forgets.
  }
}

export const loadMe = (slug: string) => read<Me>(meKey(slug));
export const saveMe = (slug: string, me: Me) => {
  write(meKey(slug), me);
  write(NAME_KEY, me.name);
};
/** Last name typed on this device, to prefill the next event. */
export const loadLastName = () => read<string>(NAME_KEY) ?? "";

export const loadAdminToken = (slug: string) => read<string>(adminKey(slug));
export const saveAdminToken = (slug: string, token: string) => write(adminKey(slug), token);
