import { useEffect } from "react";
import { useStoreConfig } from "./useStoreConfig";

const DEFAULT_LOGO = "/logo.png";
const KEY = "ef_store_logo";

/**
 * Store logo uploaded in Admin → Settings, falling back to /logo.png.
 * The last known logo is remembered so the old one doesn't flash on load.
 * Also uses the logo as the browser-tab icon.
 */
export const useStoreLogo = (): string => {
  const config = useStoreConfig();
  const remembered = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
  const logo = config ? config.logoUrl || DEFAULT_LOGO : remembered || DEFAULT_LOGO;

  useEffect(() => {
    if (!config) return;
    if (config.logoUrl) localStorage.setItem(KEY, config.logoUrl);
    else localStorage.removeItem(KEY);
  }, [config]);

  useEffect(() => {
    if (logo === DEFAULT_LOGO) return;
    document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]').forEach((l) => {
      l.href = logo;
      l.removeAttribute("sizes");
      l.type = "";
    });
  }, [logo]);

  return logo;
};
