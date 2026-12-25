import { useEffect } from "react";
import { useAppDispatch } from "../hooks";
import {
  contentApi,
  fetchContentVersions,
  CONTENT_KEY_TAGS,
  ALL_CONTENT_TAGS,
  useGetBannersQuery,
  useGetCategoriesQuery,
  useGetStoreConfigQuery,
  useGetVisiblePageSlugsQuery,
  type ContentTag,
} from "../services/contentApi";

/** How often to ask "has anything changed?" while the tab is visible. */
const CHECK_EVERY_MS = 3 * 60 * 1000;
/** Safety net: refetch all content at least this often, even with no reported change. */
const FULL_REFRESH_MS = 30 * 60 * 1000;

/**
 * Keeps cached storefront content fresh in the background. Mounted once at the app root.
 *
 * - On load, fetches the core content (banners, categories, store config, page list)
 *   so every page renders from cache with no loader.
 * - While the tab is visible: every 3 min, calls /content-version and refetches
 *   only what changed.
 * - Tab hidden: no calls. Tab shown again: checks immediately.
 * - Every 30 min: refreshes everything once, in case a change was missed.
 *
 * Refetches happen in the background: components keep showing the current data
 * until the new data arrives, so customers never see a loader for this.
 */
const ContentSync = () => {
  const dispatch = useAppDispatch();

  // Subscribing here keeps the core content loaded and live on every page.
  // Categories and store config may have been seeded from localStorage
  // (contentPersist.ts) for an instant header; refetch them on load so the
  // saved copy is replaced with fresh data straight away.
  useGetBannersQuery();
  useGetCategoriesQuery(undefined, { refetchOnMountOrArgChange: true });
  useGetStoreConfigQuery(undefined, { refetchOnMountOrArgChange: true });
  useGetVisiblePageSlugsQuery();

  useEffect(() => {
    let known: Record<string, number> | null = null; // last counters seen
    let lastFullRefresh = Date.now();
    let checking = false;
    let timer: number | undefined;

    const invalidate = (tags: ContentTag[]) => {
      if (tags.length) dispatch(contentApi.util.invalidateTags(tags));
    };

    const check = async () => {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        if (Date.now() - lastFullRefresh >= FULL_REFRESH_MS) {
          lastFullRefresh = Date.now();
          invalidate(ALL_CONTENT_TAGS);
        }

        const latest = await fetchContentVersions();
        if (known) {
          const stale = new Set<ContentTag>();
          for (const [key, tags] of Object.entries(CONTENT_KEY_TAGS)) {
            if ((latest[key] ?? 0) !== (known[key] ?? 0)) tags.forEach((t) => stale.add(t));
          }
          invalidate([...stale]);
        }
        // The first check only records a baseline: the data was just fetched.
        known = latest;
      } catch {
        // Offline or server hiccup: keep showing cached data, try again next tick.
      } finally {
        checking = false;
      }
    };

    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(check, CHECK_EVERY_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        check(); // catch up straight away when the customer comes back
        start();
      } else {
        window.clearInterval(timer); // hidden tab: no calls at all
      }
    };

    check();
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [dispatch]);

  return null;
};

export default ContentSync;
