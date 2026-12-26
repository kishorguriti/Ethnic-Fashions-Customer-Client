export interface Coupon {
  _id: string;
  code: string;
  description: string;
  type: "percentage" | "flat";
  value: number;
  maxDiscountCap: number | null;
  minOrderValue: number;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  /** Welcome offer: valid only on the customer's first order */
  firstOrderOnly?: boolean;
  /** Who it's for: everyone, first-time customers, or regulars */
  audience?: "all" | "new" | "loyal";
  loyalMinOrders?: number;
  loyalWindowDays?: number;
  /** Customer-facing explanation when blocked (e.g. "2 more orders to unlock it") */
  unavailableMessage?: string | null;
  /** Set by the server when this customer can't use it (e.g. "Already used", "First order only") */
  unavailableReason?: string | null;
}

export interface AppliedCoupon {
  couponId:       string;
  code:           string;
  description:    string;
  type:           "percentage" | "flat";
  value:          number;
  maxDiscountCap: number | null;
  discountAmount: number;
  finalAmount:    number;
}
