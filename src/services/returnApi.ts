import axiosInstance from "./axiosInstance";

export type ReturnReason =
  | "size_issue"
  | "defective"
  | "wrong_item"
  | "changed_mind"
  | "color_mismatch"
  | "not_as_described"
  | "other";

export interface ReturnRequestPayload {
  orderId: string;
  reason: ReturnReason;
  reasonText?: string;
  type?: "return" | "exchange";
  items?: Array<{ variant: string; quantity: number }>;
  /** Cloudinary URLs from uploadReturnImage(), shown to the admin on review. */
  customerImages?: string[];
}

export interface ReturnRecordItem {
  name: string;
  color?: string;
  size?: string;
  image?: string;
  quantity: number;
  lineTotal: number;
}

export interface ReturnRecord {
  _id: string;
  returnNumber: string;
  orderNumber: string;
  reason: string;
  reasonText?: string;
  type: "return" | "exchange";
  amount: number;
  // 'received' is a real backend state that was missing from this union.
  status: "pending" | "approved" | "pickup_scheduled" | "picked_up" | "received" | "rejected" | "processing" | "refunded";
  /** Reverse pickup, set by the store once scheduled */
  pickup?: {
    date?: string | null;
    slot?: string;
    courier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    pickedUpAt?: string | null;
  };
  timeline?: { status: string; note?: string; at: string }[];
  items?: ReturnRecordItem[];
  customerImages?: string[];
  refund?: { method?: string; amount?: number; at?: string | null };
  adminNote?: string;
  createdAt: string;
}

export const REASON_OPTIONS: { value: ReturnReason; label: string }[] = [
  { value: "size_issue", label: "Size issue" },
  { value: "defective", label: "Defective / damaged" },
  { value: "wrong_item", label: "Wrong item received" },
  { value: "color_mismatch", label: "Colour mismatch" },
  { value: "not_as_described", label: "Not as described" },
  { value: "changed_mind", label: "Changed my mind" },
  { value: "other", label: "Other" },
];

export const requestReturn = async (payload: ReturnRequestPayload): Promise<ReturnRecord> => {
  const res = await axiosInstance.post("/returns", payload);
  return res.data.data.return;
};

export const getMyReturns = async (): Promise<{ returns: ReturnRecord[]; total: number }> => {
  const res = await axiosInstance.get("/returns");
  return res.data.data;
};

export const getMyReturn = async (id: string): Promise<ReturnRecord> => {
  const res = await axiosInstance.get(`/returns/${id}`);
  return res.data.data.return;
};

/**
 * Uploads one reference photo for a return request and resolves with its URL.
 *
 * Goes to a customer-authorised route: the staff /assets/upload endpoint is
 * role-guarded to admin/partner and would 403 here.
 */
export const uploadReturnImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await axiosInstance.post("/assets/return-upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data.asset.url as string;
};
