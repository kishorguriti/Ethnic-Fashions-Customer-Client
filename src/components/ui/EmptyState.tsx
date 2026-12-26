import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import {
  ArrowRightOutlined, CarOutlined, SafetyCertificateOutlined, SwapOutlined,
} from "@ant-design/icons";

type Variant = "cart" | "wishlist";

interface Props {
  variant: Variant;
  title: string;
  subtitle: string;
  primaryLabel?: string;
  primaryTo?: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  /** Router state for the primary button (e.g. { from } so login returns here) */
  primaryState?: unknown;
}

/** Bag / heart illustration drawn inline so it scales crisply and needs no asset. */
const Illustration: React.FC<{ variant: Variant }> = ({ variant }) => (
  <svg viewBox="0 0 200 200" className="empty-illustration" aria-hidden="true">
    <defs>
      <linearGradient id={`es-g-${variant}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f5e6ff" />
        <stop offset="100%" stopColor="#ffe4ef" />
      </linearGradient>
      <linearGradient id={`es-s-${variant}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#9333ea" />
        <stop offset="100%" stopColor="#db2777" />
      </linearGradient>
    </defs>
    <circle cx="100" cy="100" r="88" fill={`url(#es-g-${variant})`} />
    <circle cx="44" cy="52" r="5" fill="#f9a8d4" />
    <circle cx="160" cy="62" r="3.5" fill="#c4b5fd" />
    <circle cx="152" cy="150" r="5" fill="#fbcfe8" />
    {variant === "cart" ? (
      <g fill="none" stroke={`url(#es-s-${variant})`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M62 82h76l-7 70a10 10 0 0 1-10 9H79a10 10 0 0 1-10-9z" fill="#fff" />
        <path d="M82 92V74a18 18 0 0 1 36 0v18" />
        <path d="M86 124c4 6 24 6 28 0" />
      </g>
    ) : (
      <path
        d="M100 150s-44-26-44-58a24 24 0 0 1 44-13 24 24 0 0 1 44 13c0 32-44 58-44 58z"
        fill="#fff" stroke={`url(#es-s-${variant})`} strokeWidth="6" strokeLinejoin="round"
      />
    )}
  </svg>
);

const EmptyState: React.FC<Props> = ({
  variant, title, subtitle,
  primaryLabel = "Start Shopping", primaryTo = "/products",
  secondaryLabel, secondaryTo, primaryState,
}) => {
  const navigate = useNavigate();
  return (
    <section className="premium-empty-state">
      <Illustration variant={variant} />
      <h2 className="pes-title">{title}</h2>
      <p className="pes-subtitle">{subtitle}</p>

      <div className="pes-actions">
        <Button type="primary" size="large" className="pes-primary" onClick={() => navigate(primaryTo, primaryState ? { state: primaryState } : undefined)}>
          {primaryLabel} <ArrowRightOutlined />
        </Button>
        {secondaryLabel && secondaryTo && (
          <Button size="large" className="pes-secondary" onClick={() => navigate(secondaryTo)}>
            {secondaryLabel}
          </Button>
        )}
      </div>

      <ul className="pes-perks">
        <li><CarOutlined /> Free delivery on eligible orders</li>
        <li><SwapOutlined /> Easy returns</li>
        <li><SafetyCertificateOutlined /> 100% authentic</li>
      </ul>
    </section>
  );
};

export default EmptyState;
