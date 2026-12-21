import axiosInstance from "./axiosInstance";

export interface Review {
  _id: string;
  product: string | { _id: string; name: string; slug: string };
  customerName: string;
  variantLabel?: string;
  rating: number;
  title?: string;
  comment?: string;
  images: string[];
  status?: "published" | "hidden";
  editedAt?: string | null;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

export type ReviewSort = "newest" | "highest" | "lowest" | "photos";

export interface ReviewPayload {
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
}

export const getProductReviews = async (
  productId: string,
  params: { page?: number; limit?: number; sort?: ReviewSort; rating?: number } = {},
): Promise<{ reviews: Review[]; total: number; page: number; pages: number; summary: ReviewSummary }> => {
  const res = await axiosInstance.get(`/reviews/product/${productId}`, { params });
  return res.data.data;
};

export const getReviewEligibility = async (
  productId: string,
): Promise<{ canReview: boolean; hasPurchased: boolean; review: Review | null }> => {
  const res = await axiosInstance.get(`/reviews/eligibility/${productId}`);
  return res.data.data;
};

export const getMyReviews = async (): Promise<Review[]> => {
  const res = await axiosInstance.get("/reviews/mine");
  return res.data.data.reviews;
};

export const createReview = async (productId: string, body: ReviewPayload): Promise<Review> => {
  const res = await axiosInstance.post("/reviews", { productId, ...body });
  return res.data.data.review;
};

export const updateReview = async (id: string, body: ReviewPayload): Promise<Review> => {
  const res = await axiosInstance.patch(`/reviews/${id}`, body);
  return res.data.data.review;
};

export const deleteReview = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/reviews/${id}`);
};

export const uploadReviewImage = async (file: File): Promise<string> => {
  const fd = new FormData();
  fd.append("image", file);
  const res = await axiosInstance.post("/assets/review-upload", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data.asset.url as string;
};
