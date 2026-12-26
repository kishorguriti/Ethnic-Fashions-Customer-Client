import axiosInstance from "./axiosInstance";

export interface StoreConfig {
  storeName: string;
  tagline?: string;
  logoUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  /** Store address from Admin → Settings (may contain line breaks) */
  storeAddress?: string;
  shipping: {
    freeShippingEnabled: boolean;
    freeShippingThreshold: number;
    standardShippingFee: number;
    expressShippingFee: number;
  };
  announcement: { enabled: boolean; text: string };
  /** Visible social links from Admin → Settings → Social Media */
  socialLinks?: { platform: string; url: string }[];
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
  /** Card background set in admin: brand gradient, plain colour, image or video */
  bgType?: "default" | "color" | "image" | "video";
  bgColor?: string;
  bgImageUrl?: string;
  bgVideoUrl?: string;
  textColor?: string;
  overlayOpacity?: number;
}

export const getStoreConfig = async (): Promise<StoreConfig> => {
  const res = await axiosInstance.get("/store/config");
  return res.data.data;
};
