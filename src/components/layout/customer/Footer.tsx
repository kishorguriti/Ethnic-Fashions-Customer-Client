import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Input, Button, Space } from "antd";
import {
  FacebookFilled,
  InstagramOutlined,
  TwitterOutlined,
  YoutubeFilled,
  PinterestOutlined,
  LinkedinFilled,
  WhatsAppOutlined,
} from "@ant-design/icons";
import { useStoreConfig } from "../../../hooks/useStoreConfig";

const SOCIAL_ICONS: Record<string, { icon: React.ReactNode; label: string }> = {
  facebook:  { icon: <FacebookFilled />, label: "Facebook" },
  instagram: { icon: <InstagramOutlined />, label: "Instagram" },
  twitter:   { icon: <TwitterOutlined />, label: "X (Twitter)" },
  youtube:   { icon: <YoutubeFilled />, label: "YouTube" },
  pinterest: { icon: <PinterestOutlined />, label: "Pinterest" },
  linkedin:  { icon: <LinkedinFilled />, label: "LinkedIn" },
  whatsapp:  { icon: <WhatsAppOutlined />, label: "WhatsApp" },
};
import { useGetVisiblePageSlugsQuery } from "../../../services/contentApi";

// `page` = the admin-managed static page behind the link. Links to a page an
// admin has switched off (Admin → Content → Static Pages) are hidden.
type FooterLink = { label: string; to: string; page?: string };
const FOOTER_COLUMNS: { title: string; className: string; links: FooterLink[] }[] = [
  {
    title: "Company",
    className: "col-6 col-md-3",
    links: [
      { label: "About Us", to: "/about-us", page: "about-us" },
      { label: "Careers", to: "/careers", page: "careers" },
      { label: "Press", to: "/press", page: "press" },
      { label: "Sustainability", to: "/sustainability", page: "sustainability" },
    ],
  },
  {
    title: "Customer Service",
    className: "col-6 col-md-3",
    links: [
      { label: "Help & Support", to: "/customer-support" },
      { label: "Contact Us", to: "/contact-us", page: "contact-us" },
      { label: "Shipping Info", to: "/shipping", page: "shipping" },
      { label: "Returns & Refunds", to: "/returns", page: "returns" },
      { label: "FAQ", to: "/customer-support#faq" },
    ],
  },
  {
    title: "Legal",
    className: "col-6 col-md-2",
    links: [
      { label: "Privacy Policy", to: "/privacy-policy", page: "privacy-policy" },
      { label: "Terms & Conditions", to: "/terms", page: "terms" },
      { label: "Shipping Policy", to: "/shipping", page: "shipping" },
      { label: "Return & Refund Policy", to: "/returns", page: "returns" },
      { label: "Cancellation Policy", to: "/cancellation", page: "cancellation" },
    ],
  },
];

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const socialLinks = useStoreConfig()?.socialLinks ?? [];
  // null until loaded (or if it fails) → show every link rather than none
  const { data: visibleSlugs } = useGetVisiblePageSlugsQuery();
  const visible = useMemo(() => (visibleSlugs ? new Set(visibleSlugs) : null), [visibleSlugs]);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row">
          {FOOTER_COLUMNS.map((col) => {
            const links = col.links.filter((l) => !l.page || !visible || visible.has(l.page));
            if (!links.length) return null; // every link in this column is switched off
            return (
              <div key={col.title} className={`${col.className} footer-col`}>
                <h5>{col.title}</h5>
                <ul>
                  {links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {/* Stay Connected Column */}
          <div className="col-12 col-md-4 footer-col">
            <h5>Stay Connected</h5>
            <p className="newsletter-text">
              Subscribe to our newsletter for exclusive offers and updates.
            </p>
            <Input placeholder="Your email" className="subscribe-input" />
            <Button type="primary" className="subscribe-btn">
              Subscribe
            </Button>

            {socialLinks.length > 0 && (
              <div className="social-icons">
                {socialLinks.map((l) => SOCIAL_ICONS[l.platform] && (
                  <a key={l.platform} href={l.url} target="_blank" rel="noopener noreferrer"
                     aria-label={SOCIAL_ICONS[l.platform].label} title={SOCIAL_ICONS[l.platform].label}>
                    {SOCIAL_ICONS[l.platform].icon}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Copyright Row */}
      <div className="footer-bottom">
        <p>
          © {currentYear}{" "}
          <span className="brand-name">
            <span className="brand-primary">Ethnic</span>{" "}
            <span className="brand-accent">Fashion</span>
          </span>
          . All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
