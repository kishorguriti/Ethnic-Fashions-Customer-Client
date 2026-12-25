import type { StoreConfig } from "../services/storeConfigApi";
import { useGetStoreConfigQuery } from "../services/contentApi";

/**
 * Store config (live offers, announcement, shipping, contact). Served from the
 * shared RTK Query cache and refreshed in the background by <ContentSync />
 * when an admin changes offers or settings. Returns null until the first load.
 */
export const useStoreConfig = (): StoreConfig | null => useGetStoreConfigQuery().data ?? null;

/**
 * Mirrors the server rule (order.service → shippingFeeFor):
 * standard is free when orderValue (after BOGO, before coupon) ≥ threshold.
 * Display only — the server computes the amount actually charged.
 */
export const shippingFor = (
  config: StoreConfig | null,
  method: "standard" | "express",
  orderValue: number,
): number => {
  if (!config) return 0;
  const s = config.shipping;
  if (method === "express") return s.expressShippingFee;
  return s.freeShippingEnabled && orderValue >= s.freeShippingThreshold ? 0 : s.standardShippingFee;
};

/** ₹ still needed for free standard delivery; 0 once qualified or when disabled. */
export const amountToFreeShipping = (config: StoreConfig | null, orderValue: number): number => {
  if (!config?.shipping.freeShippingEnabled) return 0;
  return Math.max(0, config.shipping.freeShippingThreshold - orderValue);
};
