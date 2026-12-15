import React, { useEffect, useRef, useState } from "react";
import type { Category } from "../../../types/category";

interface Props {
  categories: Category[];
  onOpen: (slug: string) => void;
}

/**
 * "Curved screen" category carousel.
 *
 * Cards sit on the inside of a cylinder facing the viewer: the focused card is
 * furthest back, cards to the left/right come forward and turn in towards the
 * centre — like standing inside a curved display. It runs from the first to
 * the last category (no looping) and is driven by one animated `pos` value (in card units) that eases towards
 * `target`, so drag, swipe, trackpad and autoplay all glide the same way.
 */
const STEP_DEG = 24;     // angle between neighbouring cards on the cylinder
const VISIBLE = 3.4;     // cards beyond this offset fade out
const EASE = 0.1;        // per-frame easing towards target (0..1)
const AUTOPLAY_MS = 3800;

const GAP = 1.14;        // centre-to-centre spacing between cards, in card widths

const CategoryWave: React.FC<Props> = ({ categories, onOpen }) => {
  const n = categories.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef(0);
  const target = useRef(0);
  const raf = useRef<number | null>(null);
  const kick = useRef<() => void>(() => {});
  const bend = useRef(0); // 0 = flat row, 1 = full curve
  const engaged = useRef(false); // a card is hovered or keyboard-focused
  const inView = useRef(false);  // carousel section is on screen
  const lastInteract = useRef(0);
  const drag = useRef<{ x: number; start: number; moved: boolean; lastX: number; lastT: number; v: number } | null>(null);
  const [active, setActive] = useState(0);

  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const cardWidth = () => cardRefs.current.find(Boolean)?.offsetWidth || 240;

  /**
   * Allowed range for the focused position. Near the ends we stop early so the
   * row stays filled edge-to-edge instead of centring the first/last card and
   * leaving a blank half-screen beside it.
   */
  const bounds = (): [number, number] => {
    const W = stageRef.current?.clientWidth || 0;
    const w = cardWidth();
    const step = (STEP_DEG * Math.PI) / 180;
    const R = (w * GAP) / (2 * Math.sin(step / 2));
    let k = 0; // cards that fit fully on one side of the focused card (curved layout)
    while ((k + 1) * step < Math.PI / 2 && R * Math.sin((k + 1) * step) + w / 2 <= W / 2) k++;
    // leave about one card's worth of breathing room past the first/last card
    k = Math.max(0, k - 1);
    const mid = (n - 1) / 2;
    return [Math.min(k, mid), Math.max(n - 1 - k, mid)];
  };
  const clamp = (t: number) => {
    const [lo, hi] = bounds();
    return Math.max(lo, Math.min(hi, t));
  };
  const goTo = (t: number) => {
    target.current = clamp(t);
    lastInteract.current = Date.now();
    kick.current();
  };

  // ── render loop ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!n) return;
    const step = (STEP_DEG * Math.PI) / 180;

    const tick = () => {
      const diff = target.current - pos.current;
      pos.current = Math.abs(diff) < 0.0005 || reduceMotion ? target.current : pos.current + diff * EASE;

      // radius chosen so neighbouring cards are GAP card-widths apart (visible gap)
      // Curve only while moving: `bend` eases to 1 during scroll/drag/slide
      // and stays curved while a card is hovered/focused; relaxes back to 0
      // (a flat row of regular cards) otherwise.
      const moving = !!drag.current?.moved || Math.abs(target.current - pos.current) > 0.01;
      const want = reduceMotion ? 0 : 1; // curve is always on
      bend.current += (want - bend.current) * (want ? 0.16 : 0.08);
      if (Math.abs(want - bend.current) < 0.002) bend.current = want;
      const c = bend.current;
      const w = cardWidth();

      const R = (w * GAP) / (2 * Math.sin(step / 2));

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const o = i - pos.current;
        const a = Math.abs(o);
        if (a > VISIBLE + 0.6) {
          el.style.visibility = "hidden";
          return;
        }
        const th = o * step;
        const flatX = o * w * GAP;
        const x = flatX + (R * Math.sin(th) - flatX) * c;
        const z = R * (1 - Math.cos(th)) * c; // edges come forward, centre stays back
        el.style.visibility = "visible";
        el.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${(-o * STEP_DEG * c).toFixed(2)}deg)`;
        el.style.zIndex = String(Math.round(a * 10));
        el.style.opacity = String(Math.max(0, Math.min(1, VISIBLE + 0.6 - a)));
        el.classList.toggle("is-active", a < 0.5);
      });

      const idx = Math.max(0, Math.min(n - 1, Math.round(pos.current)));
      setActive((p) => (p === idx ? p : idx));

      raf.current = pos.current !== target.current || drag.current || bend.current !== want ? requestAnimationFrame(tick) : null;
    };

    const start = () => {
      if (raf.current == null) raf.current = requestAnimationFrame(tick);
    };
    kick.current = start;
    // begin with the row filled from the left edge
    pos.current = target.current = clamp(target.current);
    start();
    const onResize = () => {
      target.current = clamp(target.current);
      start();
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (raf.current != null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [n, reduceMotion]);

  // ── while the carousel is on screen the header's category row is redundant:
  //    flag it on <body> so the header can tuck that row away
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        document.body.classList.toggle("cat-wave-in-view", entry.isIntersecting);
        // count as "focused" only when most of the carousel is visible
        inView.current = entry.intersectionRatio >= 0.6;
      },
      { threshold: [0, 0.15, 0.6, 1] }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      document.body.classList.remove("cat-wave-in-view");
    };
  }, []);

  // ── autoplay (pauses after any interaction and when tab hidden) ─────────
  useEffect(() => {
    if (reduceMotion || n < 2) return;
    const id = window.setInterval(() => {
      // auto-advance only while the section is on screen (and not while the
      // visitor is pointing at / dragging a card)
      if (document.hidden || drag.current || engaged.current || !inView.current) return;
      if (Date.now() - lastInteract.current < AUTOPLAY_MS) return;
      // advance; after the last card glide back to the first
      const [lo, hi] = bounds();
      goTo(target.current >= hi - 0.01 ? lo : Math.round(target.current) + 1);
      lastInteract.current = 0;
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [n, reduceMotion]);

  // ── horizontal wheel / trackpad (vertical page scroll is left alone) ────
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let settle: number | undefined;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const [lo, hi] = bounds();
      target.current = Math.max(lo - 0.3, Math.min(hi + 0.3, target.current + e.deltaX / (cardWidth() * 1.2)));
      lastInteract.current = Date.now();
      kick.current();
      clearTimeout(settle);
      settle = window.setTimeout(() => goTo(Math.round(target.current)), 140);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      clearTimeout(settle);
    };
  }, [n]);

  // ── drag / swipe with momentum ──────────────────────────────────────────
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, start: target.current, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
    lastInteract.current = Date.now();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      stageRef.current?.setPointerCapture?.(e.pointerId);
      stageRef.current?.classList.add("is-dragging");
    }
    if (!d.moved) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.v = 0.8 * ((e.clientX - d.lastX) / dt) + 0.2 * d.v;
    d.lastX = e.clientX;
    d.lastT = now;
    const t = d.start - dx / (cardWidth() * 0.9);
    // resist dragging past either end
    const [lo, hi] = bounds();
    target.current = t < lo ? lo + (t - lo) * 0.3 : t > hi ? hi + (t - hi) * 0.3 : t;
    lastInteract.current = Date.now();
    kick.current();
  };
  const onPointerUp = () => {
    const d = drag.current;
    stageRef.current?.classList.remove("is-dragging");
    if (d?.moved) {
      const fling = (-d.v * 260) / (cardWidth() * 0.9); // px/ms → cards
      goTo(Math.round(target.current + Math.max(-4, Math.min(4, fling))));
    }
    setTimeout(() => (drag.current = null), 0); // click handler still sees `moved`
  };

  const onCardClick = (i: number, slug: string) => {
    if (drag.current?.moved) return;
    // open if this card is focused, or can't be brought any closer (near an end)
    if (Math.abs(clamp(i) - target.current) < 0.5) onOpen(slug);
    else goTo(i); // side card → bring it into focus
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") goTo(Math.round(target.current) + 1);
    if (e.key === "ArrowLeft") goTo(Math.round(target.current) - 1);
  };

  if (!n) return null;

  return (
    <div className="cat-wave">
      <div
        ref={stageRef}
        className="cat-wave-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        role="listbox"
        aria-label="Shop by category"
      >
        <div className="cat-wave-ring">
          {categories.map((cat, i) => (
            <div
              key={cat._id}
              ref={(el) => { cardRefs.current[i] = el; }}
              className="cat-wave-card"
              role="option"
              aria-selected={i === active}
              tabIndex={0}
              onClick={() => onCardClick(i, cat.slug)}
              onMouseEnter={() => { engaged.current = true; kick.current(); }}
              onMouseLeave={() => { engaged.current = false; kick.current(); }}
              onFocus={() => { engaged.current = true; kick.current(); }}
              onBlur={() => { engaged.current = false; kick.current(); }}
              onKeyDown={(e) => e.key === "Enter" && onOpen(cat.slug)}
            >
              {cat.image?.url ? (
                <img src={cat.image.url} alt="" loading="lazy" draggable={false} />
              ) : (
                <div className="cat-wave-placeholder" />
              )}
              <div className="cat-wave-shade" />
              <div className="cat-wave-info">
                <span className="cat-wave-count">{cat.subcategories?.length || 0} Collections</span>
                <h3>{cat.name}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>

      {n > 1 && (
        <div className="cat-wave-dots">
          {categories.map((cat, i) => (
            <button
              key={cat._id}
              type="button"
              className={i === active ? "active" : ""}
              aria-label={cat.name}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryWave;
