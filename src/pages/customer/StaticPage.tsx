import { useEffect } from "react";
import { Spin } from "antd";
import { useGetStaticPageQuery } from "../../services/contentApi";

interface StaticPageProps {
  slug: string;
}

export default function StaticPage({ slug }: StaticPageProps) {
  // Cached per slug: revisiting a page is instant; refreshed when an admin edits pages.
  const { currentData, isFetching } = useGetStaticPageQuery(slug);
  const page = currentData ?? null;
  const loading = currentData === undefined && isFetching;

  useEffect(() => {
    if (!loading) document.title = page?.metaTitle || page?.title || "Page Not Available";
  }, [page, loading]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="container static-page py-5">
        <h2>Page Not Available</h2>
        <p className="text-muted">This page is currently unavailable. Please check back later.</p>
      </div>
    );
  }

  return (
    <div className="container static-page py-5">
      <h1 className="static-page-title mb-4">{page.title}</h1>
      <div className="static-page-content" dangerouslySetInnerHTML={{ __html: page.content }} />
    </div>
  );
}
