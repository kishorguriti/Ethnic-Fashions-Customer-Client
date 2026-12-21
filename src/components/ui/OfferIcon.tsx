import React from "react";

interface Props {
  icon?: string;
  iconUrl?: string;
  /** Rendered height; images are square-fitted, emoji scale with font-size */
  size?: number | string;
  className?: string;
}

/** Offer icon: the admin-uploaded image if present, otherwise the emoji. An empty icon means "no icon". */
const OfferIcon: React.FC<Props> = ({ icon, iconUrl, size = "1.15em", className }) =>
  iconUrl ? (
    <img
      src={iconUrl}
      alt=""
      aria-hidden
      className={className}
      style={{ width: size, height: size, objectFit: "contain", verticalAlign: "-0.2em", display: "inline-block" }}
    />
  ) : icon === "" ? null : (
    <span aria-hidden className={className} style={{ fontSize: size, lineHeight: 1 }}>
      {icon ?? "🎁"}
    </span>
  );

export default OfferIcon;
