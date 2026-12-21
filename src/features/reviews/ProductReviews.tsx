import React, { useCallback, useEffect, useState } from "react";
import { Rate, Select, Button, Image, Empty, Pagination, Progress, Skeleton } from "antd";
import { EditOutlined, CheckCircleFilled, StarFilled } from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useAppSelector } from "../../hooks";
import {
  getProductReviews, getReviewEligibility,
  type Review, type ReviewSort, type ReviewSummary,
} from "../../services/reviewApi";
import ReviewModal from "./ReviewModal";

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const PAGE_SIZE = 6;

interface Props {
  productId: string;
  productName: string;
  productImage?: string;
}

/** Ratings summary + review list on the product page. Delivered buyers can write one. */
const ProductReviews: React.FC<Props> = ({ productId, productName, productImage }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((s) => s.auth.user);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [ratingFilter, setRatingFilter] = useState<number | undefined>();
  // "loading" = the shown results are for an older query (or none yet)
  const queryKey = `${productId}|${page}|${sort}|${ratingFilter ?? ""}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const loading = loadedKey !== queryKey;

  const [eligibility, setEligibility] = useState<{ canReview: boolean; hasPurchased: boolean; review: Review | null } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    getProductReviews(productId, { page, limit: PAGE_SIZE, sort, rating: ratingFilter })
      .then((d) => { if (alive) { setReviews(d.reviews); setSummary(d.summary); setTotal(d.total); } })
      .catch(() => { if (alive) setReviews([]); })
      .finally(() => { if (alive) setLoadedKey(queryKey); });
    return () => { alive = false; };
  }, [productId, page, sort, ratingFilter, queryKey, reloadTick]);

  const loadEligibility = useCallback(() => {
    if (!user) return;
    getReviewEligibility(productId).then(setEligibility).catch(() => setEligibility(null));
  }, [productId, user]);
  useEffect(() => { loadEligibility(); }, [loadEligibility]);

  const onSaved = () => { setPage(1); setReloadTick((t) => t + 1); setLoadedKey(null); loadEligibility(); };

  // Logged out → nothing to check
  const elig = user ? eligibility : null;
  const own = elig?.review;
  const count = summary?.count ?? 0;

  const action = own ? (
    <Button icon={<EditOutlined />} onClick={() => setModalOpen(true)}>Edit your review</Button>
  ) : elig?.canReview ? (
    <Button type="primary" icon={<StarFilled />} onClick={() => setModalOpen(true)}>Write a review</Button>
  ) : !user ? (
    <Button type="link" className="p-0" onClick={() => navigate("/login", { state: { from: { pathname: `${location.pathname}#reviews` } } })}>
      Log in to review this product
    </Button>
  ) : (
    <span className="reviews-hint">Only customers who received this product can review it.</span>
  );

  return (
    <section className="product-reviews" id="reviews">
      <h4 className="product-reviews-title">Ratings &amp; Reviews</h4>

      <div className="reviews-summary">
        {summary === null ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : (
          <>
            <div className="reviews-score">
              <div className="reviews-score-big">{count ? summary.average.toFixed(1) : "–"}</div>
              <Rate disabled allowHalf value={Math.round(summary.average * 2) / 2} style={{ fontSize: 16 }} />
              <div className="reviews-score-count">{count} {count === 1 ? "review" : "reviews"}</div>
            </div>

            <div className="reviews-bars">
              {[5, 4, 3, 2, 1].map((star) => {
                const n = summary.breakdown[star as 1 | 2 | 3 | 4 | 5] || 0;
                const active = ratingFilter === star;
                return (
                  <button
                    key={star}
                    type="button"
                    className={`reviews-bar-row${active ? " active" : ""}`}
                    onClick={() => { setRatingFilter(active ? undefined : star); setPage(1); }}
                    disabled={!n && !active}
                    title={active ? "Show all ratings" : `Show ${star}-star reviews`}
                  >
                    <span className="reviews-bar-star">{star} <StarFilled /></span>
                    <Progress percent={count ? (n / count) * 100 : 0} showInfo={false} size="small" strokeColor="#c9963c" />
                    <span className="reviews-bar-count">{n}</span>
                  </button>
                );
              })}
            </div>

            <div className="reviews-cta">
              <p>Bought this? Share your thoughts with other shoppers.</p>
              {action}
            </div>
          </>
        )}
      </div>

      {count > 0 && (
        <div className="reviews-toolbar">
          <span>
            {ratingFilter ? `${total} ${ratingFilter}-star review${total === 1 ? "" : "s"}` : `${total} review${total === 1 ? "" : "s"}`}
            {ratingFilter && <Button type="link" size="small" onClick={() => { setRatingFilter(undefined); setPage(1); }}>Clear filter</Button>}
          </span>
          <Select
            value={sort}
            onChange={(v) => { setSort(v); setPage(1); }}
            style={{ width: 170 }}
            options={[
              { value: "newest", label: "Most recent" },
              { value: "highest", label: "Highest rating" },
              { value: "lowest", label: "Lowest rating" },
              { value: "photos", label: "With photos first" },
            ]}
          />
        </div>
      )}

      {loading && !reviews.length ? (
        <Skeleton active avatar paragraph={{ rows: 2 }} />
      ) : count === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No reviews yet. Be the first to share your experience!" />
      ) : (
        <div className="reviews-list">
          {reviews.map((r) => (
            <article key={r._id} className="review-item">
              <div className="review-item-head">
                <span className={`review-chip review-chip--${r.rating >= 4 ? "good" : r.rating === 3 ? "ok" : "bad"}`}>
                  {r.rating} <StarFilled />
                </span>
                {r.title && <strong className="review-item-title">{r.title}</strong>}
              </div>
              {r.comment && <p className="review-item-comment">{r.comment}</p>}
              {!!r.images?.length && (
                <Image.PreviewGroup>
                  <div className="review-item-photos">
                    {r.images.map((u) => <Image key={u} src={u} width={72} height={72} style={{ objectFit: "cover", borderRadius: 8 }} />)}
                  </div>
                </Image.PreviewGroup>
              )}
              <div className="review-item-meta">
                <span className="review-item-author">{r.customerName}</span>
                <span className="review-item-verified"><CheckCircleFilled /> Verified purchase</span>
                {r.variantLabel && <span>{r.variantLabel}</span>}
                <span>{fmtDate(r.createdAt)}{r.editedAt ? " · edited" : ""}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="d-flex justify-content-center mt-3">
          <Pagination current={page} pageSize={PAGE_SIZE} total={total} onChange={(p) => { setPage(p); document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} showSizeChanger={false} size="small" />
        </div>
      )}

      <ReviewModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        product={{ _id: productId, name: productName, image: productImage }}
        existing={own}
        onSaved={onSaved}
      />
    </section>
  );
};

export default ProductReviews;
