import React, { useEffect, useState } from "react";
import { Modal, Rate, Input, Upload, Button, Popconfirm, message } from "antd";
import { CameraOutlined, DeleteOutlined, LoadingOutlined } from "@ant-design/icons";
import {
  createReview, updateReview, deleteReview, uploadReviewImage, type Review,
} from "../../services/reviewApi";

const LABELS = ["Terrible", "Bad", "Okay", "Good", "Loved it!"];
const MAX_PHOTOS = 4;

interface Props {
  open: boolean;
  onClose: () => void;
  product: { _id: string; name: string; image?: string };
  /** Existing review → edit mode */
  existing?: Review | null;
  onSaved?: (review: Review | null) => void;
}

const apiMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

/** Write / edit / delete a product review. Used from My Orders and the product page. */
const ReviewModal: React.FC<Props> = ({ open, onClose, product, existing, onSaved }) => {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRating(existing?.rating ?? 0);
    setTitle(existing?.title ?? "");
    setComment(existing?.comment ?? "");
    setImages(existing?.images ?? []);
  }, [open, existing]);

  const addPhoto = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { message.error("Use a JPG, PNG or WebP photo"); return; }
    if (file.size > 5 * 1024 * 1024) { message.error("Each photo must be under 5 MB"); return; }
    setUploading(true);
    try {
      const url = await uploadReviewImage(file);
      setImages((prev) => [...prev, url].slice(0, MAX_PHOTOS));
    } catch (err) {
      message.error(apiMessage(err, "Photo upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!rating) { message.warning("Please choose a star rating"); return; }
    setSaving(true);
    try {
      const body = { rating, title: title.trim(), comment: comment.trim(), images };
      const saved = existing ? await updateReview(existing._id, body) : await createReview(product._id, body);
      message.success(existing ? "Your review has been updated" : "Thanks! Your review is live");
      onSaved?.(saved);
      onClose();
    } catch (err) {
      message.error(apiMessage(err, "Could not save your review"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!existing) return;
    setDeleting(true);
    try {
      await deleteReview(existing._id);
      message.success("Review deleted");
      onSaved?.(null);
      onClose();
    } catch (err) {
      message.error(apiMessage(err, "Could not delete the review"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={existing ? "Edit your review" : "Rate & review"}
      okText={existing ? "Save changes" : "Submit review"}
      onOk={save}
      okButtonProps={{ loading: saving, disabled: uploading }}
      destroyOnHidden
      footer={(_, { OkBtn, CancelBtn }) => (
        <div className="d-flex justify-content-between align-items-center">
          {existing ? (
            <Popconfirm title="Delete your review?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={remove}>
              <Button danger type="text" icon={<DeleteOutlined />} loading={deleting}>Delete</Button>
            </Popconfirm>
          ) : <span />}
          <div className="d-flex gap-2"><CancelBtn /><OkBtn /></div>
        </div>
      )}
      className="review-modal"
    >
      <div className="review-modal-product">
        {product.image && <img src={product.image} alt="" />}
        <span>{product.name}</span>
      </div>

      <div className="review-modal-stars">
        <Rate value={rating} onChange={setRating} style={{ fontSize: 32 }} />
        <span className="review-modal-label">{rating ? LABELS[rating - 1] : "Tap a star to rate"}</span>
      </div>

      <label className="review-modal-field-label">Title (optional)</label>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={100}
        placeholder="e.g. Beautiful fabric, perfect fit"
      />

      <label className="review-modal-field-label">Your review (optional)</label>
      <Input.TextArea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={4}
        maxLength={2000}
        showCount
        placeholder="What did you like or dislike? How was the quality, fit and colour?"
      />

      <label className="review-modal-field-label">Photos (optional, up to {MAX_PHOTOS})</label>
      <div className="review-modal-photos">
        {images.map((url) => (
          <div key={url} className="review-photo">
            <img src={url} alt="Review" />
            <button type="button" aria-label="Remove photo" onClick={() => setImages((p) => p.filter((u) => u !== url))}>×</button>
          </div>
        ))}
        {images.length < MAX_PHOTOS && (
          <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} beforeUpload={(f) => { addPhoto(f); return false; }} disabled={uploading}>
            <button type="button" className="review-photo-add" disabled={uploading}>
              {uploading ? <LoadingOutlined /> : <CameraOutlined />}
              <span>{uploading ? "Uploading" : "Add photo"}</span>
            </button>
          </Upload>
        )}
      </div>
    </Modal>
  );
};

export default ReviewModal;
