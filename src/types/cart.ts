import type { ProductMedia, AppliedOffer } from "./product";

export interface CartVariant {
  _id: string;
  color: string;
  size: string | null;
  sku: string;
  mrp: number;
  sellingPrice: number;
  discount: number;
  effectivePrice: number;
  offerSaving: number;
  appliedOffer: AppliedOffer | null;
  stock: number;
  reserved: number;
  available: number;
  inStock: boolean;
  media: ProductMedia[];
}

export interface CartProduct {
  _id: string;
  name: string;
  slug: string;
  brand?: string;
  category: { _id: string; name: string; slug: string };
}

export interface CartItem {
  product: CartProduct;
  variant: CartVariant;
  quantity: number;
  addedAt: string;
  lineTotal: number;
  /** Units of this line made free by a Buy X Get Y offer */
  freeQty?: number;
  /** Free units added automatically on top of `quantity` (they ship too) */
  bonusQty?: number;
  bogoOffer?: BogoOffer | null;
}

export interface BogoOffer {
  _id: string;
  title: string;
  icon?: string;
  iconUrl?: string;
  buyQty: number;
  getQty: number;
  label: string;
}

export interface AppliedPromo extends BogoOffer {
  saving: number;
  freeUnits: number;
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  totalItems: number;
  /** Buy X Get Y savings on the cart (server-computed) */
  promoDiscount: number;
  appliedPromos: AppliedPromo[];
  loading: boolean;
  /** True once the cart has been fetched at least once (spinner only before that) */
  loaded: boolean;
  mutating: boolean; // true while add/remove/update is in-flight
  error: string | null;
  // Applied coupon persisted from the cart page so checkout can reuse it.
  couponCode: string | null;
  discount: number;
}
