import { useEffect, useState } from "react";
import { getStoreConfig, type StoreConfig } from "../services/storeConfigApi";

// Fetched once per page load and shared by every component that needs it.
let cache: StoreConfig | null = null;
let inflight: Promise<StoreConfig> | null = null;

const load = () => {
  if (!inflight) {
    inflight = getStoreConfig()
      .then((c) => (cache = c))
      .catch((e) => {
        inflight = null; // allow a retry on next mount
        throw e;
      });
  }
  return inflight;
};

export const useStoreConfig = (): StoreConfig | null => {
  const [config, setConfig] = useState<StoreConfig | null>(cache);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    load().then((c) => alive && setConfig(c)).catch(() => {});
    return () => { alive = false; };
  }, []);
  return config;
};

/**
 * Mirrors the server rule (order.service → shippingFeeFor):
 * standard is free when orderValue (after BOGO, before coupon) ≥ threshold.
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
