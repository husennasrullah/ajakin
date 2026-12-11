"use client";

/**
 * Per-device identity in localStorage (no accounts): the participant token lets
 * this browser change its own vote, the admin token lets it close the poll.
 */

export interface Me {
  participantId: string;
  participantToken: string;
  name: string;
}

const meKey = (slug: string) => `sepakat:me:${slug}`;
const adminKey = (slug: string) => `sepakat:admin:${slug}`;
const NAME_KEY = "sepakat:name";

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
/** Last name typed on this device, to prefill the next vote. */
export const loadLastName = () => read<string>(NAME_KEY) ?? "";

export const loadAdminToken = (slug: string) => read<string>(adminKey(slug));
export const saveAdminToken = (slug: string, token: string) => write(adminKey(slug), token);
