import axiosInstance from "./axiosInstance";

export interface StoreConfig {
  storeName: string;
  tagline?: string;
  logoUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  shipping: {
    freeShippingEnabled: boolean;
    freeShippingThreshold: number;
    standardShippingFee: number;
    expressShippingFee: number;
  };
  announcement: { enabled: boolean; text: string };
  /** Live Buy X Get Y offers */
  promotions: Promotion[];
}

export interface Promotion {
  _id: string;
  title: string;
  /** Admin-chosen emoji, e.g. 🎄 🪔 🐂 */
  icon: string;
  /** Uploaded image icon; takes precedence over `icon` */
  iconUrl?: string;
  type: "bogo" | "percentage" | "flat";
  buyQty?: number;
  getQty?: number;
  endsAt: string;
  /** e.g. "Buy 3 Get 1 Free", "20% Off (up to ₹500)" */
  label: string;
  /** e.g. "On 3 selected products", "On Sarees", "On everything" */
  scope: string;
  categorySlug?: string;
}

export const getStoreConfig = async (): Promise<StoreConfig> => {
  const res = await axiosInstance.get("/store/config");
  return res.data.data;
};
