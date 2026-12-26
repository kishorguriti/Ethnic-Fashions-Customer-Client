import { useStoreConfig } from "../../hooks/useStoreConfig";
import { ImageSkeleton, ProductCardSkeleton } from "../../components/ui/LoadingSkeletons";
import { Row, Col, Select, Switch, Checkbox, Collapse, Empty, Pagination, Card, Drawer, Button } from "antd";
import { FilterOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useGetCategoryBySlugQuery, useGetProductsQuery } from "../../services/contentApi";
import ProductCard from "./ProductCard";
import type { ProductFilters } from "../../types/product";
import type { Category } from "../../types/category";

// ── Subcategory picker shown when a top-level category is selected ────────────
const SubcategoryPicker = ({ category, onSelect }: { category: Category; onSelect: (slug: string) => void }) => {
  const subs = category.subcategories ?? [];
  return (
    <div className="container collection-container">
      <div className="collection-header">
        <h5>Our Collection</h5>
        <h1>{category.name}</h1>
        <p>Choose a collection to explore</p>
      </div>
      <Row gutter={[{ xs: 12, sm: 16, md: 24 }, { xs: 16, sm: 20, md: 24 }]}>
        {subs.map((sub) => (
          <Col xs={12} sm={8} md={6} key={sub._id}>
            <Card
              hoverable
              onClick={() => onSelect(sub.slug)}
              style={{
                borderRadius: 12,
                overflow: "hidden",
                cursor: "pointer",
                textAlign: "center",
              }}
              cover={
                sub.image?.url ? (
                  <img
                    src={sub.image.url}
                    alt={sub.name}
                    style={{ height: 180, objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      height: 180,
                      background: "linear-gradient(135deg,#8e2de2,#f209a2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      fontSize: 32,
                    }}
                  >
                    {sub.name.charAt(0)}
                  </div>
                )
              }
            >
              <Card.Meta
                title={<span style={{ fontSize: 14, fontWeight: 600 }}>{sub.name}</span>}
              />
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

// ── Main collection page ──────────────────────────────────────────────────────
const ProductCollection = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const categorySlug = searchParams.get("category") || "";
  const searchQuery = (searchParams.get("search") || "").trim();
  const offerParam = (searchParams.get("offer") || "").trim();
  const storeConfig = useStoreConfig();
  const promo = storeConfig?.promotions.find((p) => p._id === offerParam);

  // Category details (top-level vs subcategory, filters). Cached per slug, so
  // revisiting a category is instant. currentData is only ever this slug's data.
  const { currentData: categoryData, isLoading: catLoading } = useGetCategoryBySlugQuery(categorySlug, {
    skip: !categorySlug,
  });
  const category = categorySlug ? categoryData ?? null : null;

  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<string>("newest");
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Reset filters when category changes
  useEffect(() => {
    setSelectedFilters({});
    setInStockOnly(false);
    setPage(1);
  }, [categorySlug, searchQuery, offerParam]);

  // Determine if the selected category is top-level (has subcategories, no parent)
  const isTopLevel =
    category &&
    category.slug === categorySlug &&
    (category.subcategories?.length ?? 0) > 0 &&
    !category.parent;

  // Only fetch products if we're on a subcategory or "All Products"
  const skipProducts = !!(isTopLevel && !searchQuery && !offerParam); // show subcategory picker instead
  const filters = useMemo(() => {
    const f: ProductFilters = {
      category: categorySlug || undefined,
      search: searchQuery || undefined,
      offer: offerParam || undefined,
      sortBy: sortBy as ProductFilters["sortBy"],
      inStock: inStockOnly || undefined,
      page,
      limit: 12,
    };
    Object.entries(selectedFilters).forEach(([key, values]) => {
      if (values.length > 0) f[key] = values.join(",");
    });
    return f;
  }, [categorySlug, searchQuery, offerParam, sortBy, inStockOnly, page, selectedFilters]);

  // Cached per filter set: back/forward navigation renders instantly with no
  // skeleton. Refetches only when products/offers changed (ContentSync) or the
  // cached copy is older than 5 minutes, and then in the background.
  const productsQ = useGetProductsQuery(filters, { skip: skipProducts, refetchOnMountOrArgChange: 300 });
  const listData = productsQ.currentData;
  const list = listData?.products ?? [];
  const total = listData?.total ?? 0;
  const pages = listData?.pages ?? 1;
  // Skeleton only when there is nothing for these filters yet
  const productsLoading = !listData && productsQ.isFetching;
  const listLoaded = !!listData || productsQ.isError;

  const handleFilterChange = (key: string, values: string[]) => {
    setSelectedFilters((prev) => ({ ...prev, [key]: values }));
    setPage(1);
  };

  const clearAll = () => {
    setSelectedFilters({});
    setInStockOnly(false);
    setPage(1);
  };

  const activeFilterCount = Object.values(selectedFilters).flat().length + (inStockOnly ? 1 : 0);

  // ── Top-level category: show subcategory picker ───────────────────────────
  if (catLoading && categorySlug) {
    return (
      <div className="container py-5">
        <Row gutter={[{ xs: 12, sm: 16, md: 24 }, { xs: 16, sm: 20, md: 24 }]}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Col xs={12} sm={8} md={6} key={i}>
              <ImageSkeleton height={180} />
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  if (isTopLevel && category && !searchQuery && !offerParam) {
    return (
      <SubcategoryPicker
        category={category}
        onSelect={(slug) => {
          setSearchParams({ category: slug });
          navigate(`/products?category=${slug}`, { replace: true });
        }}
      />
    );
  }

  // ── Subcategory or All Products: show product grid ────────────────────────
  const filterableAttributes = category?.filterableAttributes || [];
  const categoryTitle = offerParam
    ? promo ? promo.label : "Special Offers"
    : searchQuery
    ? `Results for "${searchQuery}"`
    : category?.name || (categorySlug ? categorySlug : "All Products");

  return (
    <div className="container collection-container">
      <div className="collection-header">
        <h5>{offerParam ? (promo?.title || "Special Offer") : searchQuery ? "Search" : "Our Collection"}</h5>
        <h1>{categoryTitle}</h1>
        <p>
          {offerParam
            ? productsLoading
              ? "Loading offer products…"
              : `${total} ${total === 1 ? "product" : "products"} in this offer${promo?.type === "bogo" ? " · the cheapest items in each set are free" : ""}`
            : searchQuery
            ? productsLoading
              ? "Searching…"
              : `${total} ${total === 1 ? "product" : "products"} found`
            : "Discover timeless elegance in every piece"}
        </p>
      </div>

      <Row gutter={40}>
        {/* Dynamic Filter Sidebar */}
        <Col lg={6} md={8} xs={0}>
          <div className="filter-sidebar">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="m-0">Filters</h5>
              <a onClick={clearAll} style={{ fontSize: "12px", cursor: "pointer" }}>Clear All</a>
            </div>
            <div className="border-top" />

            {filterableAttributes.length > 0 ? (
              <Collapse
                ghost
                expandIconPosition="end"
                defaultActiveKey={filterableAttributes.slice(0, 2).map((f) => f.key)}
                className="px-0"
              >
                {filterableAttributes.map((filter) => (
                  <Collapse.Panel header={filter.label} key={filter.key} className="filter-section">
                    <Checkbox.Group
                      className="filter-checkbox-group"
                      value={selectedFilters[filter.key] || []}
                      onChange={(vals) => handleFilterChange(filter.key, vals as string[])}
                    >
                      {filter.options.map((option) => (
                        <Checkbox key={option} value={option}>
                          {filter.type === "color" ? (
                            <span className="d-flex align-items-center gap-2">
                              <span style={{
                                display: "inline-block", width: 14, height: 14,
                                borderRadius: "50%", background: option.toLowerCase(), border: "1px solid #ddd",
                              }} />
                              {option}
                            </span>
                          ) : option}
                        </Checkbox>
                      ))}
                    </Checkbox.Group>
                  </Collapse.Panel>
                ))}
              </Collapse>
            ) : (
              !categorySlug && (
                <p className="text-muted small mt-3">Select a category to see filters</p>
              )
            )}

            <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
              <span className="small fw-bold">In Stock Only</span>
              <Switch
                size="small"
                checked={inStockOnly}
                onChange={(v) => { setInStockOnly(v); setPage(1); }}
              />
            </div>
          </div>
        </Col>

        {/* Product Grid */}
        <Col lg={18} md={16} xs={24}>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div className="d-flex align-items-center gap-2">
              {/* Mobile filter button — only visible on xs/sm */}
              <button
                className="mobile-filter-btn"
                onClick={() => setMobileFilterOpen(true)}
              >
                <FilterOutlined />
                Filters
                {activeFilterCount > 0 && (
                  <span className="filter-badge">{activeFilterCount}</span>
                )}
              </button>
              <span className="text-muted small">
                {productsLoading ? "Loading..." : `${total} item${total !== 1 ? "s" : ""}`}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2">
              <span className="small d-none d-sm-inline">Sort by:</span>
              <Select
                value={sortBy}
                onChange={(v) => { setSortBy(v); setPage(1); }}
                style={{ width: 160 }}
                bordered={false}
                options={[
                  { value: "newest",     label: "Newest First" },
                  { value: "price_asc",  label: "Price: Low to High" },
                  { value: "price_desc", label: "Price: High to Low" },
                  { value: "discount",   label: "Best Discount" },
                ]}
              />
            </div>
          </div>

          {productsLoading || !listLoaded ? (
            <Row gutter={[{ xs: 12, sm: 16, md: 24 }, { xs: 16, sm: 20, md: 24 }]}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Col lg={8} sm={12} xs={12} key={i}><ProductCardSkeleton /></Col>
              ))}
            </Row>
          ) : list.length === 0 ? (
            <Empty description="No products found" />
          ) : (
            <>
              <Row gutter={[{ xs: 12, sm: 16, md: 24 }, { xs: 16, sm: 20, md: 24 }]}>
                {list.map((product) => (
                  <Col lg={8} sm={12} xs={12} key={product._id}>
                    <ProductCard product={product} />
                  </Col>
                ))}
              </Row>
              {pages > 1 && (
                <div className="d-flex justify-content-center mt-5">
                  <Pagination
                    current={page}
                    total={total}
                    pageSize={12}
                    onChange={(p) => {
                      setPage(p);
                      // New page → back to the top (otherwise mobile is left at the footer
                      // while the grid briefly shrinks to the loading skeleton)
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    showSizeChanger={false}
                  />
                </div>
              )}
            </>
          )}
        </Col>
      </Row>

      {/* ── Mobile Filter Drawer ─────────────────────────────────────────────── */}
      <Drawer
        title="Filters"
        placement="bottom"
        height="80vh"
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        className="mobile-filter-drawer"
        styles={{ body: { padding: 0 } }}
        extra={
          <Button type="text" size="small" onClick={clearAll} style={{ color: "#888" }}>
            Clear all
          </Button>
        }
      >
        <div className="mobile-filter-content" style={{ overflowY: "auto", height: "calc(80vh - 140px)" }}>
          {filterableAttributes.length > 0 ? (
            <Collapse
              ghost
              expandIconPosition="end"
              defaultActiveKey={filterableAttributes.slice(0, 2).map((f) => f.key)}
            >
              {filterableAttributes.map((filter) => (
                <Collapse.Panel header={filter.label} key={filter.key} className="filter-section">
                  <Checkbox.Group
                    className="filter-checkbox-group"
                    value={selectedFilters[filter.key] || []}
                    onChange={(vals) => handleFilterChange(filter.key, vals as string[])}
                  >
                    {filter.options.map((option) => (
                      <Checkbox key={option} value={option}>
                        {filter.type === "color" ? (
                          <span className="d-flex align-items-center gap-2">
                            <span style={{
                              display: "inline-block", width: 14, height: 14,
                              borderRadius: "50%", background: option.toLowerCase(), border: "1px solid #ddd",
                            }} />
                            {option}
                          </span>
                        ) : option}
                      </Checkbox>
                    ))}
                  </Checkbox.Group>
                </Collapse.Panel>
              ))}
            </Collapse>
          ) : (
            <p className="text-muted small mt-3 px-4">Select a category to see filters</p>
          )}

          <div className="filter-in-stock-row">
            <span className="small fw-bold">In Stock Only</span>
            <Switch
              size="small"
              checked={inStockOnly}
              onChange={(v) => { setInStockOnly(v); setPage(1); }}
            />
          </div>
        </div>

        <div className="mobile-filter-footer">
          <Button className="btn-clear" onClick={clearAll}>Clear All</Button>
          <Button
            type="primary"
            className="btn-apply"
            onClick={() => setMobileFilterOpen(false)}
          >
            Show {total} Results
          </Button>
        </div>
      </Drawer>
    </div>
  );
};

export default ProductCollection;
