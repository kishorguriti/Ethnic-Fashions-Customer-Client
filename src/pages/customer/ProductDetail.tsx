import { colorName } from "../../utils/colorName";
import ProductReviews from "../../features/reviews/ProductReviews";
import { firstImageUrl } from "../../utils/media";
import { ImageSkeleton } from "../../components/ui/LoadingSkeletons";
import OfferIcon from "../../components/ui/OfferIcon";
import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Row, Col, Breadcrumb, Tag, Button, Alert, Divider,
  Skeleton, Result, Tooltip, Image, message,
} from "antd";
import { ShoppingCartOutlined, HeartOutlined, HeartFilled } from "@ant-design/icons";
import { Icon } from "@iconify/react";
import { fetchProductBySlug, clearSelected } from "../../features/products/productSlice";
import { addToCart } from "../../features/cart/cartSlice";
import { toggleWishlist } from "../../features/wishlist/wishlistSlice";
import { useGetCategoryBySlugQuery } from "../../services/contentApi";
import { useAppDispatch, useAuthSelector, useWishlistSelector } from "../../hooks";
import type { RootState } from "../../store";

interface ParentCategory {
  name: string;
  slug: string;
}

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selected: product, detailStatus, detailNotFound, detailError } = useSelector((state: RootState) => state.products);
  const { user }                              = useAuthSelector();
  const { wishlistedIds, toggling }           = useWishlistSelector();

  // Subcategory (cached) → its parent, for the breadcrumb. Backend populates
  // parent as { name, slug } when fetching by slug.
  const categorySlug = product?.category?.slug;
  const { currentData: productCategory } = useGetCategoryBySlugQuery(categorySlug ?? "", { skip: !categorySlug });
  const rawParent = productCategory?.parent as unknown as ParentCategory | null | undefined;
  const parentCategory = rawParent && typeof rawParent === "object" ? rawParent : null;
  const [selectedColor, setSelectedColor]     = useState("");
  const [selectedSize, setSelectedSize]       = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [cartAdded, setCartAdded]             = useState(false);

  useEffect(() => {
    if (slug) dispatch(fetchProductBySlug(slug));
    return () => { dispatch(clearSelected()); };
  }, [slug, dispatch]);

  useEffect(() => {
    if (!product) return;

    const firstVariant = product.variants.find((v) => v.isActive) ?? product.variants[0];
    setSelectedColor(firstVariant?.color ?? "");
    setSelectedSize(firstVariant?.size ?? null);
    setActiveImageIndex(0);
  }, [product]);

  const uniqueColors = useMemo(() => {
    if (!product) return [];
    const seen = new Set<string>();
    return product.variants
      .filter((v) => v.isActive)
      .reduce<string[]>((acc, v) => {
        if (!seen.has(v.color)) { seen.add(v.color); acc.push(v.color); }
        return acc;
      }, []);
  }, [product]);

  // Standard size order — variants come back in DB insertion order, not size order
  const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    const seen = new Set<string>();
    const sizes: string[] = [];
    product.variants
      .filter((v) => v.isActive && v.color === selectedColor && v.size)
      .forEach((v) => {
        if (!seen.has(v.size!)) { seen.add(v.size!); sizes.push(v.size!); }
      });
    return sizes.sort((a, b) => {
      const ai = SIZE_ORDER.indexOf(a);
      const bi = SIZE_ORDER.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
  }, [product, selectedColor]);

  const selectedVariant = useMemo(() => {
    if (!product) return null;
    if (sizesForColor.length > 0) {
      return (
        product.variants.find(
          (v) => v.isActive && v.color === selectedColor && v.size === selectedSize
        ) ?? null
      );
    }
    return product.variants.find((v) => v.isActive && v.color === selectedColor) ?? null;
  }, [product, selectedColor, selectedSize, sizesForColor]);

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    // Keep current size if available in the new color, otherwise fall back to first available
    const sameSize = selectedSize
      ? product?.variants.find((v) => v.isActive && v.color === color && v.size === selectedSize)?.size
      : null;
    const fallback = product?.variants.find((v) => v.isActive && v.color === color && v.size)?.size ?? null;
    setSelectedSize(sameSize ?? fallback);
    setActiveImageIndex(0);
  };

  const isWishlisted = selectedVariant ? wishlistedIds.includes(selectedVariant._id) : false;
  const isToggling   = selectedVariant ? toggling === selectedVariant._id : false;

  const handleAddToCart = () => {
    if (!selectedVariant) return;
    if (!user) { navigate("/login"); return; }
    dispatch(addToCart({ variantId: selectedVariant._id, quantity: 1 }))
      .unwrap()
      .then(() => { setCartAdded(true); message.success("Added to cart!"); setTimeout(() => setCartAdded(false), 2000); })
      .catch((err: string) => message.error(err || "Failed to add to cart"));
  };

  const handleWishlist = () => {
    if (!selectedVariant) return;
    if (!user) { navigate("/login"); return; }
    dispatch(toggleWishlist({ variantId: selectedVariant._id, isWishlisted }))
      .unwrap()
      .then(() => message.success(isWishlisted ? "Removed from wishlist" : "Added to wishlist!"))
      .catch((err: string) => message.error(err || "Wishlist action failed"));
  };

  // Skeleton until the request has actually finished — including the very first
  // render before it starts — so "not found" never flashes while loading.
  if (detailStatus === "idle" || detailStatus === "loading" || (detailStatus === "succeeded" && !product)) {
    return (
      <div className="container py-5">
        <Row gutter={40}>
          <Col lg={12} xs={24}><ImageSkeleton aspectRatio="1 / 1.15" style={{ maxHeight: 560 }} /></Col>
          <Col lg={12} xs={24}><Skeleton active paragraph={{ rows: 10 }} /></Col>
        </Row>
      </div>
    );
  }

  if (detailStatus === "failed" && !detailNotFound) {
    return (
      <Result
        status="warning"
        title="Couldn't load this product"
        subTitle={detailError}
        extra={<Button type="primary" onClick={() => slug && dispatch(fetchProductBySlug(slug))}>Try again</Button>}
      />
    );
  }

  if (!product) {
    return (
      <Result
        status="404"
        title="Product not found"
        subTitle="This product may no longer be available."
        extra={<Button type="primary" onClick={() => navigate("/products")}>Browse Products</Button>}
      />
    );
  }

  const media = selectedVariant?.media ?? [];

  const breadcrumbItems = [
    { title: <Link to="/">Home</Link> },
    ...(parentCategory
      ? [{ title: <Link to={`/products?category=${parentCategory.slug}`}>{parentCategory.name}</Link> }]
      : []),
    { title: <Link to={`/products?category=${product.category.slug}`}>{product.category.name}</Link> },
    { title: product.name },
  ];

  return (
    <div className="container product-detail-container py-4">
      <Breadcrumb items={breadcrumbItems} className="mb-4" />

      <Row gutter={[40, 32]}>
        {/* ── Image Gallery ── */}
        <Col lg={12} md={12} xs={24}>
          <div className="product-gallery">
            <div className="gallery-main">
              {media.length === 0 ? (
                <div className="gallery-placeholder">
                  <Icon icon="mdi:image-off" width="64" color="#ccc" />
                </div>
              ) : media[activeImageIndex]?.resourceType === "video" ? (
                <video
                  key={media[activeImageIndex]._id}
                  src={media[activeImageIndex].url}
                  controls
                  playsInline
                  preload="metadata"
                  className="gallery-main-media"
                  style={{ background: "#000", objectFit: "contain" }}
                />
              ) : (
                <Image
                  src={media[activeImageIndex]?.url}
                  alt={product.name}
                  className="gallery-main-media"
                  preview={{ mask: "Zoom" }}
                />
              )}
            </div>

            {media.length > 1 && (
              <div className="gallery-thumbs">
                {media.map((m, i) => (
                  <div
                    key={m._id}
                    className={`gallery-thumb ${i === activeImageIndex ? "active" : ""}`}
                    onClick={() => setActiveImageIndex(i)}
                  >
                    {m.resourceType === "video" ? (
                      <span style={{ position: "relative", display: "block", width: "100%", height: "100%" }}>
                        <video
                          src={m.url}
                          muted
                          playsInline
                          preload="metadata"
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", background: "#000" }}
                        />
                        <Icon
                          icon="mdi:play-circle"
                          width="28"
                          color="#fff"
                          style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", filter: "drop-shadow(0 0 2px rgba(0,0,0,.6))" }}
                        />
                      </span>
                    ) : (
                      <img src={m.url} alt={`view ${i + 1}`} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Col>

        {/* ── Product Info ── */}
        <Col lg={12} md={12} xs={24}>
          <div className="product-info-panel">
            <h1 className="product-detail-name special-font-cls">{product.name}</h1>

            {selectedVariant && (
              <p className="text-muted small mb-1">SKU: {selectedVariant.sku}</p>
            )}

            {/* Price block */}
            {selectedVariant && (
              <div className="product-detail-price">
                <span className="price-current">
                  ₹{(selectedVariant.effectivePrice ?? selectedVariant.sellingPrice).toLocaleString()}
                </span>
                {selectedVariant.mrp > (selectedVariant.effectivePrice ?? selectedVariant.sellingPrice) && (
                  <>
                    <span className="price-mrp">₹{selectedVariant.mrp.toLocaleString()}</span>
                    <Tag color="volcano">
                      {selectedVariant.totalDiscount ?? selectedVariant.discount}% OFF
                    </Tag>
                  </>
                )}
                {selectedVariant.appliedOffer && (
                  <Tag color="magenta" className="ms-1">{selectedVariant.appliedOffer.title}</Tag>
                )}
                {product.bogoOffer && (
                  <div style={{ fontSize: 13, color: "#7a1030", marginTop: 6, fontWeight: 600 }}>
                    <OfferIcon icon={product.bogoOffer.icon} iconUrl={product.bogoOffer.iconUrl} /> {product.bogoOffer.label} — {product.bogoOffer.title}. Add {product.bogoOffer.buyQty + product.bogoOffer.getQty} to your cart; the cheapest {product.bogoOffer.getQty > 1 ? `${product.bogoOffer.getQty} are` : "one is"} free.
                  </div>
                )}
                {(selectedVariant.offerSaving ?? 0) > 0 && (
                  <div style={{ fontSize: 13, color: "#52c41a", marginTop: 4 }}>
                    You save ₹{selectedVariant.offerSaving!.toLocaleString()} with this offer
                  </div>
                )}
              </div>
            )}

            {/* Stock alert */}
            {selectedVariant && !selectedVariant.inStock && (
              <Alert message="Out of Stock" type="warning" showIcon className="mt-2 mb-1" />
            )}

            <Divider />

            {/* Color swatches */}
            <div className="selector-section">
              <p className="selector-label">
                Color: <strong>{colorName(selectedColor)}</strong>
              </p>
              <div className="color-swatches">
                {uniqueColors.map((color) => {
                  const variant = product.variants.find((v) => v.color === color && v.isActive);
                  return (
                    <Tooltip title={colorName(color)} key={color}>
                      <div
                        className={`color-swatch ${selectedColor === color ? "active" : ""} ${!variant?.inStock ? "out-of-stock" : ""}`}
                        style={{ background: color.toLowerCase() }}
                        onClick={() => handleColorSelect(color)}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            {/* Size selector */}
            {sizesForColor.length > 0 && (
              <div className="selector-section">
                <p className="selector-label">
                  Size: <strong>{selectedSize}</strong>
                </p>
                <div className="size-options">
                  {sizesForColor.map((size) => {
                    const v = product.variants.find(
                      (x) => x.color === selectedColor && x.size === size
                    );
                    return (
                      <div
                        key={size}
                        className={`size-chip ${selectedSize === size ? "active" : ""} ${!v?.inStock ? "out-of-stock" : ""}`}
                        onClick={() => v?.inStock && setSelectedSize(size)}
                      >
                        {size}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CTA buttons */}
            <div className="cta-row mt-4">
              <Button
                type="primary"
                size="large"
                className="btnPrimary btn-add-cart"
                disabled={!selectedVariant?.inStock}
                onClick={handleAddToCart}
                icon={<ShoppingCartOutlined />}
              >
                {cartAdded ? "Added to Cart!" : "Add to Cart"}
              </Button>
              <Button
                size="large"
                icon={isWishlisted
                  ? <HeartFilled style={{ color: "#f209a2" }} />
                  : <HeartOutlined />
                }
                className="btn-wishlist"
                loading={isToggling}
                onClick={handleWishlist}
              />
            </div>

            <Divider />

            {/* Product attributes table */}
            {Object.keys(product.attributes).length > 0 && (
              <div className="product-attributes">
                <h6 className="mb-3">Product Details</h6>
                <table className="attributes-table">
                  <tbody>
                    {Object.entries(product.attributes).map(([key, value]) => (
                      <tr key={key}>
                        <td className="attr-key">
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </td>
                        <td className="attr-value">
                          {Array.isArray(value) ? value.join(", ") : value}
                        </td>
                      </tr>
                    ))}
                    {product.brand && (
                      <tr>
                        <td className="attr-key">Brand</td>
                        <td className="attr-value">{product.brand}</td>
                      </tr>
                    )}
                    {product.tags.length > 0 && (
                      <tr>
                        <td className="attr-key">Tags</td>
                        <td className="attr-value">
                          <div className="d-flex flex-wrap gap-1">
                            {product.tags.map((t) => (
                              <Tag key={t}>{t}</Tag>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Description */}
            {product.description && (
              <div className="mt-3">
                <h6>Description</h6>
                <p className="text-muted lh-lg">{product.description}</p>
              </div>
            )}
          </div>
        </Col>
      </Row>

      <ProductReviews
        productId={product._id}
        productName={product.name}
        productImage={firstImageUrl(media)}
      />
    </div>
  );
};

export default ProductDetail;
