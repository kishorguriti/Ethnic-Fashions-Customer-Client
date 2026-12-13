import React, { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";

// Shows the product video on a card when one exists, otherwise the image.
// Videos are muted + looped (browsers only autoplay muted video) and only
// load/play while the card is on screen, so a grid of cards stays light.
const prefersStill = () => {
  if (typeof window === "undefined") return true;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !!(reducedMotion || saveData);
};

const CardMedia: React.FC<{ imageUrl?: string; videoUrl?: string; alt: string }> = ({
  imageUrl,
  videoUrl,
  alt,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false); // stays true after first view
  const [failed, setFailed] = useState(false);
  const showVideo = !!videoUrl && !failed && !prefersStill();

  useEffect(() => {
    const el = videoRef.current;
    if (!showVideo || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setLoaded(true);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [showVideo]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (visible && loaded) el.play().catch(() => { /* autoplay blocked: poster stays */ });
    else el.pause();
  }, [visible, loaded]);

  if (showVideo) {
    return (
      <video
        ref={videoRef}
        // Only attach the source once on screen so off-screen cards download nothing
        src={loaded ? videoUrl : undefined}
        poster={imageUrl}
        muted
        loop
        playsInline
        preload="none"
        aria-label={alt}
        onError={() => setFailed(true)}
      />
    );
  }

  if (imageUrl) return <img src={imageUrl} alt={alt} />;

  return (
    <div style={{ height: 280, background: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Icon icon="mdi:image-off" width="48" color="#ccc" />
    </div>
  );
};

export default CardMedia;
