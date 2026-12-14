import { afterEach, expect, it, vi } from "vitest";
import { createLocalIdentity } from "./local";

afterEach(() => vi.unstubAllGlobals());

it("keeps the existing localStorage keys separate for each app", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });

  for (const namespace of ["kapan", "sepakat", "titip"]) {
    const local = createLocalIdentity(namespace);
    const me = { participantId: `${namespace}-id`, participantToken: `${namespace}-token`, name: namespace };
    local.saveMe("room-1", me);
    local.saveAdminToken("room-1", `${namespace}-admin`);
    expect(values.get(`${namespace}:me:room-1`)).toBe(JSON.stringify(me));
    expect(values.get(`${namespace}:name`)).toBe(JSON.stringify(namespace));
    expect(values.get(`${namespace}:admin:room-1`)).toBe(JSON.stringify(`${namespace}-admin`));
    expect(local.loadMe("room-1")).toEqual(me);
    expect(local.loadLastName()).toBe(namespace);
    expect(local.loadAdminToken("room-1")).toBe(`${namespace}-admin`);
    local.clearMe("room-1");
    expect(local.loadMe("room-1")).toBeNull();
    expect(local.loadAdminToken("room-1")).toBe(`${namespace}-admin`);
  }
});
