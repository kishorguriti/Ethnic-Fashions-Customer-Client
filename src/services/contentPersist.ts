import { contentApi } from "./contentApi";
import type { store as appStore } from "../store";

/**
 * Header-critical content (category menu, store config: logo, announcement,
 * offers) remembered in localStorage so a page reload paints the header
 * instantly instead of an empty menu while the request is in flight.
 *
 * The saved copy is display-only and always replaced at once: <ContentSync />
 * refetches these on every load. Nothing price- or stock-critical is stored.
 */
const PERSISTED = [
  { endpoint: "getCategories", key: "ef_cache_categories_v1" },
  { endpoint: "getStoreConfig", key: "ef_cache_store_config_v1" },
] as const;

type Store = typeof appStore;

const read = (key: string) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
};

/** Call once, before the first render. */
export const setupContentPersistence = (store: Store) => {
  if (typeof localStorage === "undefined") return;

  // 1. Seed the cache with the last known copy (no network)
  for (const { endpoint, key } of PERSISTED) {
    const saved = read(key);
    if (saved !== undefined) {
      store.dispatch(contentApi.util.upsertQueryData(endpoint, undefined, saved));
    }
  }

  // 2. Save fresh copies whenever they change
  const last: Record<string, unknown> = {};
  store.subscribe(() => {
    const state = store.getState();
    for (const { endpoint, key } of PERSISTED) {
      const data = contentApi.endpoints[endpoint].select(undefined)(state).data;
      if (data !== undefined && data !== last[key]) {
        last[key] = data;
        try {
          localStorage.setItem(key, JSON.stringify(data));
        } catch {
          // storage full / disabled: just skip persisting
        }
      }
    }
  });
};
