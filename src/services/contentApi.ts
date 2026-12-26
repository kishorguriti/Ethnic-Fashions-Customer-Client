import { getProducts } from "./productApi";
import type { ProductFilters, ProductListResponse } from "../types/product";
import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import axiosInstance from "./axiosInstance";
import { getAllBanners } from "./bannerApi";
import { getCategories, getCategoryBySlug } from "./categoryApi";
import { getStoreConfig, type StoreConfig } from "./storeConfigApi";
import { getStaticPageBySlug, type StaticPageData } from "./staticPageApi";
import { getFaqs, type FaqData } from "./faqApi";
import type { Banner } from "../types/banner";
import type { Category } from "../types/category";

/**
 * Cached storefront content: banners, categories, store config (offers,
 * announcement, shipping), static pages and FAQs.
 *
 * Fetched once, then served from memory on every page: no loader, no API call.
 * <ContentSync /> keeps it fresh: it polls /content-version and invalidates
 * only the tags whose counter changed (see CONTENT_KEY_TAGS).
 *
 * Never put cart, checkout, orders, stock or prices to pay here: those must
 * always come fresh from the server, which re-validates them anyway.
 */

export type ContentTag = "Banners" | "Categories" | "StoreConfig" | "Pages" | "Faqs" | "Products";

/** Backend counter key → cached data that depends on it. */
export const CONTENT_KEY_TAGS: Record<string, ContentTag[]> = {
  banners:    ["Banners"],
  categories: ["Categories"],
  offers:     ["StoreConfig", "Products"], // promotions live in /store/config; offer prices show on product cards
  settings:   ["StoreConfig"],
  pages:      ["Pages"],
  faqs:       ["Faqs"],
  // Product list pages. Offers change the prices shown on cards, and a
  // category rename/deactivation changes which products a listing shows.
  products:   ["Products"],
};

export const ALL_CONTENT_TAGS: ContentTag[] = ["Banners", "Categories", "StoreConfig", "Pages", "Faqs", "Products"];

export interface GroupedBanners {
  hero: Banner[];
  promotional: Banner[];
  sub_banner: Banner[];
}

/** Banners currently inside their date window. */
const isLive = (b: Banner): boolean => {
  const now = Date.now();
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return false;
  if (b.endsAt && new Date(b.endsAt).getTime() < now) return false;
  return true;
};
const byOrder = (a: Banner, b: Banner) => a.displayOrder - b.displayOrder;

/** Wraps a service call as a queryFn, turning thrown errors into RTK Query errors. */
const run = async <T,>(fn: () => Promise<T>) => {
  try {
    return { data: await fn() };
  } catch (err: any) {
    return { error: { status: err?.response?.status ?? "FETCH_ERROR", message: err?.response?.data?.message || err?.message || "Request failed" } };
  }
};

export const contentApi = createApi({
  reducerPath: "contentApi",
  baseQuery: fakeBaseQuery<{ status: number | string; message: string }>(),
  tagTypes: ALL_CONTENT_TAGS,
  // Keep content for an hour after the last component stops using it, so
  // revisiting a page is instant. Freshness is driven by <ContentSync />.
  keepUnusedDataFor: 60 * 60,
  endpoints: (build) => ({
    getBanners: build.query<GroupedBanners, void>({
      queryFn: () =>
        run(async () => {
          const live = (await getAllBanners()).filter(isLive);
          return {
            hero:        live.filter((b) => b.placement === "hero").sort(byOrder),
            promotional: live.filter((b) => b.placement === "promotional").sort(byOrder),
            sub_banner:  live.filter((b) => b.placement === "sub_banner").sort(byOrder),
          };
        }),
      providesTags: ["Banners"],
    }),
    getCategories: build.query<Category[], void>({
      queryFn: () => run(getCategories),
      providesTags: ["Categories"],
    }),
    getCategoryBySlug: build.query<Category, string>({
      queryFn: (slug) => run(() => getCategoryBySlug(slug)),
      providesTags: ["Categories"],
    }),
    getStoreConfig: build.query<StoreConfig, void>({
      queryFn: () => run(getStoreConfig),
      providesTags: ["StoreConfig"],
    }),
    getStaticPage: build.query<StaticPageData | null, string>({
      queryFn: (slug) => run(() => getStaticPageBySlug(slug)),
      providesTags: ["Pages"],
    }),
    /** Slugs of pages an admin has switched on. */
    getVisiblePageSlugs: build.query<string[], void>({
      queryFn: () =>
        run(async () => {
          const res = await axiosInstance.get("/pages");
          const pages: { slug: string }[] = res.data?.data?.pages ?? [];
          return pages.map((p) => p.slug);
        }),
      providesTags: ["Pages"],
    }),
    /**
     * Product listing, cached per filter combination. Going back to a list you
     * just saw shows it instantly; it refetches only when an admin changes
     * products/offers (via <ContentSync />) or the copy is over 5 minutes old
     * (stock and prices are re-checked by the cart and checkout anyway).
     */
    getProducts: build.query<ProductListResponse, ProductFilters>({
      queryFn: (filters) => run(() => getProducts(filters)),
      providesTags: ["Products"],
      keepUnusedDataFor: 10 * 60,
    }),
    getFaqs: build.query<FaqData[], void>({
      queryFn: () => run(getFaqs),
      providesTags: ["Faqs"],
    }),
  }),
});

export const {
  useGetBannersQuery,
  useGetCategoriesQuery,
  useGetCategoryBySlugQuery,
  useGetStoreConfigQuery,
  useGetStaticPageQuery,
  useGetVisiblePageSlugsQuery,
  useGetFaqsQuery,
  useGetProductsQuery,
} = contentApi;

/** GET /content-version → { banners: 14, offers: 9, ... } */
export const fetchContentVersions = async (): Promise<Record<string, number>> => {
  const res = await axiosInstance.get("/content-version");
  return res.data?.data ?? {};
};
