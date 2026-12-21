import React from "react";

/**
 * Full-size shimmer block for images while loading.
 * (antd's Skeleton.Image keeps its own small size and only shows a tiny icon,
 * so it never matches the real image.) Give it a height or an aspectRatio.
 */
export const ImageSkeleton: React.FC<{
  height?: number | string;
  aspectRatio?: string;
  radius?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ height, aspectRatio, radius = 12, className = "", style }) => (
  <div
    className={`img-skeleton ${className}`}
    style={{ height, aspectRatio, borderRadius: radius, ...style }}
    aria-hidden
  >
    <svg viewBox="0 0 24 24" className="img-skeleton-icon">
      <path
        fill="currentColor"
        d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5z"
      />
    </svg>
  </div>
);

/** Placeholder with the same shape as ProductCard (image 1:1.2, tags, name, price). */
export const ProductCardSkeleton: React.FC = () => (
  <div className="product-card product-card-skeleton" aria-busy="true" aria-label="Loading product">
    <ImageSkeleton aspectRatio="1 / 1.2" radius={0} />
    <div className="product-info">
      <div className="skel-line" style={{ width: "40%", height: 18 }} />
      <div className="skel-line" style={{ width: "90%" }} />
      <div className="skel-line" style={{ width: "65%" }} />
      <div className="skel-line" style={{ width: "45%", height: 18, marginTop: "auto" }} />
    </div>
  </div>
);
