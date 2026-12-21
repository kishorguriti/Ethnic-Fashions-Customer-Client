import React from "react";
import { ImageSkeleton } from "../../components/ui/LoadingSkeletons";
import OfferIcon from "../../components/ui/OfferIcon";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import { GiftOutlined, ClockCircleOutlined, ArrowRightOutlined } from "@ant-design/icons";

import { useStoreConfig } from "../../hooks/useStoreConfig";
import type { Promotion } from "../../services/storeConfigApi";

const endsText = (iso: string) => {
  const end = new Date(iso);
  const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (days <= 1) return "Ends today";
  if (days <= 7) return `Ends in ${days} days`;
  return `Valid till ${end.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
};

const OfferCard: React.FC<{ p: Promotion }> = ({ p }) => {
  const navigate = useNavigate();
  const bgType = p.bgType || "default";
  const isVideo = bgType === "video" && !!p.bgVideoUrl;
  const isImage = bgType === "image" && !!p.bgImageUrl;
  const style: React.CSSProperties = {
    color: p.textColor || "#fff",
    ...(bgType === "color" && p.bgColor ? { background: p.bgColor } : {}),
    ...(isImage ? { backgroundImage: `url(${p.bgImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
    ...(isVideo ? { background: "#000" } : {}),
  };
  return (
    <div className={`offer-card${isImage || isVideo ? " offer-card--media" : ""}`} style={style} onClick={() => navigate(`/products?offer=${p._id}`)} role="link" tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/products?offer=${p._id}`)}>
      {isVideo && (
        <video className="offer-card-bg-video" src={p.bgVideoUrl} autoPlay muted loop playsInline aria-hidden />
      )}
      {(isImage || isVideo) && (
        <div className="offer-card-overlay" style={{ opacity: p.overlayOpacity ?? 0.35 }} aria-hidden />
      )}
      {(p.iconUrl || p.icon !== "") && (
        <span className="offer-card-icon" aria-hidden>
          <OfferIcon icon={p.icon} iconUrl={p.iconUrl} size={p.iconUrl ? 40 : 32} />
        </span>
      )}
      <h3 className="offer-card-label">{p.label}</h3>
      <p className="offer-card-title">{p.title}</p>
      <p className="offer-card-scope">{p.scope}</p>
      <div className="offer-card-footer">
        <span className="offer-card-ends"><ClockCircleOutlined /> {endsText(p.endsAt)}</span>
        <span className="offer-card-cta">Shop now <ArrowRightOutlined /></span>
      </div>
    </div>
  );
};

const Offers: React.FC = () => {
  const navigate = useNavigate();
  const config = useStoreConfig();
  const promos = config?.promotions ?? [];

  return (
    <div className="offers-page container py-5">
      <div className="collection-header">
        <h5>Limited time</h5>
        <h1>Offers</h1>
        <p>Current deals across the store, applied automatically in your cart.</p>
      </div>

      {!config ? (
        <div className="offers-grid">
          {[1, 2, 3].map((i) => <ImageSkeleton key={i} height={220} radius={16} />)}
        </div>
      ) : promos.length ? (
        <div className="offers-grid">
          {promos.map((p) => <OfferCard key={p._id} p={p} />)}
        </div>
      ) : (
        <div className="offers-empty">
          <GiftOutlined className="offers-empty-icon" />
          <h3>No offers right now</h3>
          <p>We don't have any active offers at the moment. New deals drop often, so check back soon.</p>
          <Button type="primary" size="large" shape="round" onClick={() => navigate("/products?sortBy=newest")}>
            Explore New Arrivals
          </Button>
        </div>
      )}
    </div>
  );
};

export default Offers;
