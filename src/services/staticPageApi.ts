import axiosInstance from "./axiosInstance";

export interface StaticPageData {
  title: string;
  slug: string;
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  updatedAt: string;
}

export const getStaticPageBySlug = async (slug: string): Promise<StaticPageData | null> => {
  try {
    const res = await axiosInstance.get(`/pages/${slug}`);
    return res.data?.data?.page ?? null;
  } catch {
    return null;
  }
};

/** Slugs of the pages an admin has switched on (null if it couldn't load). */
export const getVisiblePageSlugs = async (): Promise<Set<string> | null> => {
  try {
    const res = await axiosInstance.get("/pages");
    const pages: { slug: string }[] = res.data?.data?.pages ?? [];
    return new Set(pages.map((p) => p.slug));
  } catch {
    return null;
  }
};
