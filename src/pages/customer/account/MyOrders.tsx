import { colorName } from "../../../utils/colorName";
import React, { useEffect, useState } from "react";
import {
  Card, Typography, Button, Empty, Skeleton, Drawer, Descriptions, Divider,
  message, Popconfirm, Modal, Form, Select, Input, Checkbox, InputNumber,
  Upload, Image,
} from "antd";
import type { UploadFile } from "antd";
import {
  ClockCircleOutlined, CheckCircleOutlined, SyncOutlined, CarOutlined,
  HomeOutlined, CloseCircleOutlined, RollbackOutlined, FileDoneOutlined,
  PlusOutlined, DownloadOutlined,
} from "@ant-design/icons";
import { getMyOrders, getOrder, cancelOrder, downloadInvoice } from "../../../services/orderApi";
import type { Order, OrderItem } from "../../../services/orderApi";
import { getMyReviews, type Review } from "../../../services/reviewApi";
import ReviewModal from "../../../features/reviews/ReviewModal";
import { StarFilled, EditOutlined, ShoppingOutlined, HistoryOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { Segmented } from "antd";
import { useNavigate } from "react-router-dom";
import {
  requestReturn, uploadReturnImage, REASON_OPTIONS, type ReturnReason,
} from "../../../services/returnApi";

const { Title, Text } = Typography;

/**
 * Every status rendered as an icon + colour, so the state of an order is
 * legible at a glance rather than as a word in a grey tag.
 */
const STATUS_META: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
  pending:          { label: "Pending",            icon: <ClockCircleOutlined />, cls: "pill-pending" },
  confirmed:        { label: "Confirmed",          icon: <CheckCircleOutlined />, cls: "pill-confirmed" },
  processing:       { label: "Processing",         icon: <SyncOutlined spin />,   cls: "pill-processing" },
  shipped:          { label: "Shipped",            icon: <CarOutlined />,         cls: "pill-shipped" },
  delivered:        { label: "Delivered",          icon: <HomeOutlined />,        cls: "pill-delivered" },
  cancelled:        { label: "Cancelled",          icon: <CloseCircleOutlined />, cls: "pill-cancelled" },
  return_requested: { label: "Return Requested",   icon: <RollbackOutlined />,    cls: "pill-return" },
  return_approved:  { label: "Return Approved",    icon: <RollbackOutlined />,    cls: "pill-return" },
  return_received:  { label: "Return Received",    icon: <RollbackOutlined />,    cls: "pill-return" },
  returned:         { label: "Returned",           icon: <RollbackOutlined />,    cls: "pill-returned" },
};

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const statusMeta = (s: string) =>
  STATUS_META[s] ?? { label: cap((s || "").replace(/_/g, " ")), icon: <ClockCircleOutlined />, cls: "pill-pending" };

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const m = statusMeta(status);
  return (
    <span className={`order-status-pill ${m.cls}`}>
      {m.icon}
      <span>{m.label}</span>
    </span>
  );
};

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—";

const fmtShort = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const paymentLabel = (o: Order) => {
  if (o.payment.method === "cod") return o.payment.status === "paid" ? "COD · Paid" : "Cash on Delivery";
  switch (o.payment.status) {
    case "paid": return "Paid online";
    case "refunded": return "Refunded";
    case "partially_refunded": return "Partially refunded";
    case "failed": return "Payment failed";
    default: return "Payment pending";
  }
};

/**
 * Fulfilment tracker.
 *
 * Dates come from the order's own timeline where the backend recorded them, so
 * this reflects what actually happened rather than a guess. While an order is in
 * transit the courier is not yet integrated, so the promised date is the
 * server's estimate (shipped + 7 days) and is labelled as expected, not known.
 */
const OrderTracking: React.FC<{ order: Order }> = ({ order }) => {
  const STEPS = [
    { key: "placed",    label: "Order Placed", icon: <FileDoneOutlined /> },
    { key: "confirmed", label: "Confirmed",    icon: <CheckCircleOutlined /> },
    { key: "shipped",   label: "Shipped",      icon: <CarOutlined /> },
    { key: "delivered", label: "Delivered",    icon: <HomeOutlined /> },
  ];

  // First timeline entry for a status wins — later duplicates are corrections.
  const dateFor = (key: string): string | null => {
    const hit = order.timeline?.find((t) => t.status === key);
    if (hit) return hit.at;
    if (key === "placed") return order.createdAt;
    if (key === "shipped") return order.shippedAt ?? null;
    if (key === "delivered") return order.deliveredAt ?? null;
    return null;
  };

  const reached: Record<string, number> = {
    pending: 0, confirmed: 1, processing: 1, shipped: 2, delivered: 3,
    return_requested: 3, return_approved: 3, return_received: 3, returned: 3,
  };
  const currentIdx = reached[order.status] ?? 0;

  if (order.status === "cancelled") {
    return (
      <div className="order-tracking cancelled-note">
        <CloseCircleOutlined />
        <span>This order was cancelled{order.timeline?.find((t) => t.status === "cancelled")?.at
          ? ` on ${fmtShort(order.timeline.find((t) => t.status === "cancelled")!.at)}`
          : ""}.</span>
      </div>
    );
  }

  return (
    <div className="order-tracking">
      <div className="track-steps">
      {STEPS.map((step, idx) => {
        const done = idx <= currentIdx;
        const active = idx === currentIdx;
        const at = dateFor(step.key);
        return (
          <div key={step.key} className={`track-step ${done ? "is-done" : ""} ${active ? "is-active" : ""}`}>
            <div className="track-marker">
              <span className="track-icon">{step.icon}</span>
              {idx < STEPS.length - 1 && <span className="track-line" />}
            </div>
            <div className="track-body">
              <div className="track-label">{step.label}</div>
              <div className="track-date">
                {at ? fmtShort(at) : active ? "In progress" : "Pending"}
              </div>
            </div>
          </div>
        );
      })}
      </div>

      {order.status === "shipped" && order.estimatedDelivery && (
        <div className="track-eta">
          <CarOutlined />
          <span>Expected delivery by <strong>{fmtShort(order.estimatedDelivery)}</strong></span>
        </div>
      )}
    </div>
  );
};

const MyOrders: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Order | null>(null);

  // Reviews: delivered items can be rated; one review per product
  const [myReviews, setMyReviews] = useState<Record<string, Review>>({});
  const [reviewTarget, setReviewTarget] = useState<{ _id: string; name: string; image?: string } | null>(null);
  const loadMyReviews = () =>
    getMyReviews()
      .then((list) => setMyReviews(Object.fromEntries(list.map((r) => [typeof r.product === "string" ? r.product : r.product._id, r]))))
      .catch(() => {});
  useEffect(() => { loadMyReviews(); }, []);
  const canReview = (o: Order) =>
    ["delivered", "return_requested", "return_approved", "return_received", "returned"].includes(o.status);
  const [detailLoading, setDetailLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // Return request modal — can be opened from the list card OR the details drawer.
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnForm] = Form.useForm();
  // Per-line selection: keyed by variant id → { checked, quantity }
  const [returnSel, setReturnSel] = useState<Record<string, { checked: boolean; quantity: number }>>({});
  // Evidence photos already uploaded for this request.
  const [returnImages, setReturnImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const openReturn = (order: Order) => {
    returnForm.resetFields();
    const sel: Record<string, { checked: boolean; quantity: number }> = {};
    order.items.forEach((it) => {
      if (it.variant) sel[it.variant] = { checked: true, quantity: it.quantity };
    });
    setReturnSel(sel);
    setReturnImages([]);
    setReturnOrder(order);
    setReturnOpen(true);
  };

  const setLineChecked = (variant: string, checked: boolean) =>
    setReturnSel((prev) => ({ ...prev, [variant]: { ...prev[variant], checked } }));

  // Clamped here as well as on the input: a typed value can otherwise land in
  // state above the ordered quantity, and the server rejects it outright.
  const setLineQty = (variant: string, quantity: number, max: number) =>
    setReturnSel((prev) => ({
      ...prev,
      [variant]: { ...prev[variant], quantity: Math.max(1, Math.min(quantity, max)) },
    }));

  // Live refund estimate from the current selection.
  const returnEstimate = (order: Order | null) =>
    !order ? 0 : order.items.reduce((sum, it) => {
      const s = it.variant ? returnSel[it.variant] : undefined;
      return s?.checked ? sum + it.unitPrice * s.quantity : sum;
    }, 0);

  // "recent" = last 6 months (default); "older" = everything before that
  const [range, setRange] = useState<"recent" | "older">("recent");
  const [counts, setCounts] = useState<{ recent: number; older: number }>({ recent: 0, older: 0 });

  const load = (r: "recent" | "older" = range) => {
    setLoading(true);
    getMyOrders({ limit: 50, range: r })
      .then((res) => {
        setOrders(res.orders);
        setTotalOrders(res.total ?? res.orders.length);
        setCounts({ recent: res.recentCount ?? 0, older: res.olderCount ?? 0 });
      })
      .catch((err: any) => message.error(err.response?.data?.message || "Failed to load orders"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(range); }, [range]);

  const openDetails = async (id: string) => {
    setDetailLoading(true);
    setDetail(null);
    try {
      const order = await getOrder(id);
      setDetail(order);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to load order");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCancel = async (id: string) => {
    setCancelling(true);
    try {
      const updated = await cancelOrder(id);
      message.success("Order cancelled");
      setDetail(updated);
      load();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not cancel this order");
    } finally {
      setCancelling(false);
    }
  };

  const handleInvoice = async (id: string) => {
    setInvoiceLoading(true);
    try {
      await downloadInvoice(id);
    } catch (err: any) {
      // Error bodies arrive as a Blob because of responseType: "blob"
      let msg: string | undefined;
      try { msg = JSON.parse(await err.response?.data?.text?.())?.message; } catch { /* not JSON */ }
      message.error(msg || "Invoice is not available yet");
    } finally {
      setInvoiceLoading(false);
    }
  };

  const canCancel = (o: Order) => !["shipped", "delivered", "cancelled", "returned"].includes(o.status);

  // Return is allowed only for delivered orders that are still inside the return
  // window. The window is per-product (returnPeriodDays) and the backend supplies
  // `returnEligibleUntil`; if it's absent we allow (delivered).
  const returnWindowOpen = (o: Order) =>
    !o.returnEligibleUntil || Date.now() <= new Date(o.returnEligibleUntil).getTime();
  const canReturn = (o: Order) => o.status === "delivered" && returnWindowOpen(o);
  const windowClosed = (o: Order) => o.status === "delivered" && !returnWindowOpen(o);
  const hasInvoice = (o: Order) => o.payment.status === "paid";

  // Uploads immediately and keeps only the resulting URL — the request payload
  // carries URLs, not files.
  const handleUpload = async (file: File) => {
    if (returnImages.length >= 5) {
      message.warning("You can attach up to 5 photos");
      return false;
    }
    setUploading(true);
    try {
      const url = await uploadReturnImage(file);
      setReturnImages((prev) => [...prev, url]);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Could not upload that photo");
    } finally {
      setUploading(false);
    }
    return false; // stop antd's own upload
  };

  const submitReturn = async () => {
    if (!returnOrder) return;
    try {
      const values = await returnForm.validateFields();

      // Collect the selected lines.
      const selectedItems = returnOrder.items
        .filter((it) => it.variant && returnSel[it.variant]?.checked && returnSel[it.variant]?.quantity > 0)
        .map((it) => ({ variant: it.variant as string, quantity: returnSel[it.variant!].quantity }));

      if (selectedItems.length === 0) {
        message.warning("Select at least one item to return");
        return;
      }

      // If every line is fully selected, omit `items` for a clean whole-order return.
      const allFull =
        selectedItems.length === returnOrder.items.length &&
        returnOrder.items.every((it) => it.variant && returnSel[it.variant]?.quantity === it.quantity);

      setReturnLoading(true);
      await requestReturn({
        orderId: returnOrder._id,
        reason: values.reason as ReturnReason,
        reasonText: values.reasonText || undefined,
        items: allFull ? undefined : selectedItems,
        customerImages: returnImages.length ? returnImages : undefined,
      });
      message.success("Return request submitted. We'll review it shortly.");
      setReturnOpen(false);
      returnForm.resetFields();
      setReturnImages([]);
      setDetail(null);       // close the drawer if it was open
      load();                // refresh so the order shows its new return status
    } catch (err: any) {
      if (err?.errorFields) return; // form validation
      message.error(err.response?.data?.message || "Could not submit return request");
    } finally {
      setReturnLoading(false);
    }
  };

  const uploadFileList: UploadFile[] = returnImages.map((url, idx) => ({
    uid: String(idx),
    name: `photo-${idx + 1}.jpg`,
    status: "done",
    url,
  }));

  return (
    <Card className="orders-container-card" variant="borderless">
      <div className="orders-head d-flex justify-content-between align-items-center mb-4">
        <div>
          <Title level={3} className="section-title m-0">My Orders</Title>
          <Text type="secondary" className="small">
            {range === "recent" ? "Orders from the last 6 months" : "Orders placed more than 6 months ago"}
          </Text>
        </div>
        {!loading && totalOrders > 0 && (
          <Text type="secondary" className="small">{totalOrders} order{totalOrders === 1 ? "" : "s"}</Text>
        )}
      </div>

      {(counts.older > 0 || range === "older") && (
        <Segmented
          className="orders-range-toggle mb-4"
          value={range}
          onChange={(v) => setRange(v as "recent" | "older")}
          options={[
            { value: "recent", label: `Last 6 months${counts.recent ? ` (${counts.recent})` : ""}` },
            { value: "older", label: `Older orders${counts.older ? ` (${counts.older})` : ""}` },
          ]}
        />
      )}

      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : orders.length === 0 ? (
        <div className="orders-empty-state">
          <div className="oes-icon"><ShoppingOutlined /></div>
          <h3 className="oes-title">
            {range === "older"
              ? "No older orders"
              : counts.older > 0 ? "No orders in the last 6 months" : "You haven't placed an order yet"}
          </h3>
          <p className="oes-text">
            {range === "older"
              ? "Everything you've ordered is in the last 6 months."
              : counts.older > 0
                ? `You have ${counts.older} older order${counts.older === 1 ? "" : "s"} from before then. Take a look, or find something new.`
                : "When you place an order, you can track it, download invoices and request returns right here."}
          </p>
          <div className="oes-actions">
            {range === "recent" && counts.older > 0 && (
              <Button size="large" className="oes-secondary" icon={<HistoryOutlined />} onClick={() => setRange("older")}>
                View older orders
              </Button>
            )}
            {range === "older" && (
              <Button size="large" className="oes-secondary" onClick={() => setRange("recent")}>
                Back to recent orders
              </Button>
            )}
            <Button type="primary" size="large" className="oes-primary" onClick={() => navigate("/products")}>
              Start shopping <ArrowRightOutlined />
            </Button>
          </div>
        </div>
      ) : (
        orders.map((order) => (
          <Card key={order._id} className="order-item-card mb-4" variant="outlined">
            <div className="order-header d-flex justify-content-between align-items-start mb-3">
              <div>
                <Title level={5} className="m-0 order-number">Order #{order.orderNumber}</Title>
                <Text type="secondary" className="small">Placed on {fmtDate(order.createdAt)}</Text>
              </div>
              <StatusPill status={order.status} />
            </div>

            <div className="product-thumbnails mb-3 d-flex align-items-center gap-2 flex-wrap">
              {order.items.slice(0, 4).map((it, idx) =>
                it.image ? (
                  <div key={idx} className="thumb-wrapper">
                    <img src={it.image} alt={it.name} />
                  </div>
                ) : null
              )}
              {order.items.length > 4 && (
                <span className="thumb-more">+{order.items.length - 4}</span>
              )}
            </div>

            {/* Compact tracker on the card; the drawer carries the full one. */}
            {!["cancelled"].includes(order.status) && <OrderTracking order={order} />}

            <div className="order-footer d-flex justify-content-between align-items-center flex-wrap gap-3 pt-3">
              <div>
                <Text type="secondary" className="d-block small">Total Amount</Text>
                <Text strong className="total-price">₹{order.total.toLocaleString("en-IN")}</Text>
                <Text type="secondary" className="d-block small">{paymentLabel(order)}</Text>
              </div>
              <div className="order-actions d-flex align-items-center gap-2 flex-wrap">
                {canReturn(order) && (
                  <Button className="return-order-btn" icon={<RollbackOutlined />} onClick={() => openReturn(order)}>
                    Return
                  </Button>
                )}
                <Button className="view-details-btn" onClick={() => openDetails(order._id)}>
                  View Details
                </Button>
              </div>
            </div>

            {["return_requested", "return_approved", "return_received", "returned"].includes(order.status) && (
              <div className="return-status-note mt-3">
                <RollbackOutlined />
                <span>Return status: <b>{statusMeta(order.status).label}</b></span>
              </div>
            )}
          </Card>
        ))
      )}

      <Drawer
        title={detail ? `Order #${detail.orderNumber}` : "Order details"}
        open={detailLoading || !!detail}
        onClose={() => setDetail(null)}
        width={480}
        className="order-detail-drawer"
        // Site header is position:fixed z-index:1100 — keep the drawer above it
        // so its title isn't hidden behind the header on mobile.
        zIndex={1300}
      >
        {detailLoading || !detail ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : (
          <>
            <div className="drawer-status-row mb-3">
              <StatusPill status={detail.status} />
            </div>

            <div className="drawer-tracking-panel mb-3">
              <OrderTracking order={detail} />
            </div>

            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Placed on">{fmtDate(detail.createdAt)}</Descriptions.Item>
              <Descriptions.Item label={detail.status === "delivered" ? "Delivered on" : "Estimated delivery"}>
                {fmtDate(detail.status === "delivered" ? detail.deliveredAt : detail.estimatedDelivery)}
              </Descriptions.Item>
              <Descriptions.Item label="Payment">{paymentLabel(detail)}</Descriptions.Item>
            </Descriptions>

            <Divider>Items</Divider>
            {detail.items.map((it, idx) => (
              <div key={idx} className="d-flex justify-content-between align-items-center mb-3" style={{ gap: 12 }}>
                {it.image && <img src={it.image} alt={it.name} style={{ width: 48, height: 58, objectFit: "cover", borderRadius: 6 }} />}
                <div className="flex-grow-1">
                  <Text strong className="d-block" style={{ fontSize: 13 }}>{it.name}</Text>
                  <Text type="secondary" className="small">
                    {it.size ? `Size: ${it.size} · ` : ""}Color: {colorName(it.color)} · Qty: {it.quantity}
                  </Text>
                  {canReview(detail) && it.product && (
                    <div className="mt-1">
                      {myReviews[it.product] ? (
                        <Button size="small" type="link" className="p-0 order-review-link" icon={<EditOutlined />}
                          onClick={() => setReviewTarget({ _id: it.product!, name: it.name, image: it.image })}>
                          You rated {myReviews[it.product].rating}★ · Edit review
                        </Button>
                      ) : (
                        <Button size="small" className="order-review-btn" icon={<StarFilled />}
                          onClick={() => setReviewTarget({ _id: it.product!, name: it.name, image: it.image })}>
                          Rate &amp; review
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <Text strong>₹{it.lineTotal.toLocaleString("en-IN")}</Text>
              </div>
            ))}

            <Divider />
            <div className="d-flex justify-content-between"><Text type="secondary">Subtotal</Text><Text>₹{detail.subtotal.toLocaleString("en-IN")}</Text></div>
            {detail.discount > 0 && (
              <div className="d-flex justify-content-between"><Text type="secondary">Discount{detail.couponCode ? ` (${detail.couponCode})` : ""}</Text><Text type="success">−₹{detail.discount.toLocaleString("en-IN")}</Text></div>
            )}
            <div className="d-flex justify-content-between"><Text type="secondary">Shipping</Text><Text>{detail.shippingFee > 0 ? `₹${detail.shippingFee}` : "FREE"}</Text></div>
            <div className="d-flex justify-content-between"><Text type="secondary">Tax</Text><Text>₹{detail.tax.toLocaleString("en-IN")}</Text></div>
            <div className="d-flex justify-content-between mt-2"><Text strong>Total</Text><Text strong>₹{detail.total.toLocaleString("en-IN")}</Text></div>

            {detail.shippingAddress && (
              <>
                <Divider>Delivery Address</Divider>
                <Text className="d-block">{detail.shippingAddress.fullName}</Text>
                <Text type="secondary" className="d-block">{detail.shippingAddress.addressLine1}</Text>
                {detail.shippingAddress.addressLine2 && <Text type="secondary" className="d-block">{detail.shippingAddress.addressLine2}</Text>}
                <Text type="secondary" className="d-block">{detail.shippingAddress.city}, {detail.shippingAddress.state} — {detail.shippingAddress.pincode}</Text>
                <Text type="secondary" className="d-block">{detail.shippingAddress.phone}</Text>
              </>
            )}

            {hasInvoice(detail) && (
              <Button
                block
                className="mt-4 invoice-btn"
                icon={<DownloadOutlined />}
                loading={invoiceLoading}
                onClick={() => handleInvoice(detail._id)}
              >
                Download Invoice
              </Button>
            )}

            {canCancel(detail) && (
              <Popconfirm title="Cancel this order?" description="Paid online orders are automatically refunded." okText="Yes, cancel" onConfirm={() => handleCancel(detail._id)}>
                <Button danger block className="mt-3" loading={cancelling}>Cancel Order</Button>
              </Popconfirm>
            )}

            {canReturn(detail) && (
              <Button block className="mt-3 return-order-btn" icon={<RollbackOutlined />} onClick={() => openReturn(detail)}>
                Return
              </Button>
            )}

            {windowClosed(detail) && (
              <Text type="secondary" className="d-block text-center mt-3">
                The return window for this order has closed.
              </Text>
            )}

            {["return_requested", "return_approved", "return_received", "returned"].includes(detail.status) && (
              <div className="return-status-note mt-3">
                <RollbackOutlined />
                <span>Return status: <b>{statusMeta(detail.status).label}</b></span>
              </div>
            )}
          </>
        )}
      </Drawer>

      {reviewTarget && (
        <ReviewModal
          open={!!reviewTarget}
          onClose={() => setReviewTarget(null)}
          product={reviewTarget}
          existing={myReviews[reviewTarget._id] ?? null}
          onSaved={() => loadMyReviews()}
        />
      )}

      <Modal
        open={returnOpen}
        title={returnOrder ? `Return — Order #${returnOrder.orderNumber}` : "Request Return"}
        okText="Submit Request"
        confirmLoading={returnLoading}
        onCancel={() => { setReturnOpen(false); returnForm.resetFields(); }}
        onOk={submitReturn}
        destroyOnHidden
        className="return-request-modal"
        // Must sit above the details drawer (zIndex 1300) when opened from within it.
        zIndex={1400}
      >
        <Text type="secondary" className="d-block mb-3">
          Select the items you want to return. Approved returns are refunded to your original payment method.
        </Text>

        {returnOrder && (
          <div className="return-items-list mb-3">
            {returnOrder.items.map((it: OrderItem, idx) => {
              const key = it.variant || String(idx);
              const sel = it.variant ? returnSel[it.variant] : undefined;
              const disabled = !it.variant;
              return (
                <div key={key} className="return-line d-flex align-items-center gap-2 mb-2" style={{ opacity: disabled ? 0.5 : 1 }}>
                  <Checkbox
                    checked={!!sel?.checked}
                    disabled={disabled}
                    onChange={(e) => it.variant && setLineChecked(it.variant, e.target.checked)}
                  />
                  {it.image && <img src={it.image} alt={it.name} style={{ width: 40, height: 48, objectFit: "cover", borderRadius: 6 }} />}
                  <div className="flex-grow-1">
                    <Text strong className="d-block" style={{ fontSize: 13 }}>{it.name}</Text>
                    <Text type="secondary" className="small">
                      {it.size ? `Size: ${it.size} · ` : ""}Color: {colorName(it.color)} · ₹{it.unitPrice.toLocaleString("en-IN")}
                    </Text>
                  </div>
                  <InputNumber
                    size="small"
                    min={1}
                    max={it.quantity}
                    value={sel?.quantity ?? it.quantity}
                    disabled={disabled || !sel?.checked}
                    onChange={(v) => it.variant && setLineQty(it.variant, Number(v) || 1, it.quantity)}
                    style={{ width: 64 }}
                  />
                  <Text type="secondary" className="small" style={{ whiteSpace: "nowrap" }}>/ {it.quantity}</Text>
                </div>
              );
            })}
          </div>
        )}

        <Form form={returnForm} layout="vertical">
          <Form.Item name="reason" label="Reason for return" rules={[{ required: true, message: "Please choose a reason" }]}>
            <Select placeholder="Select a reason" options={REASON_OPTIONS} />
          </Form.Item>
          <Form.Item name="reasonText" label="Additional details (optional)">
            <Input.TextArea rows={3} placeholder="Tell us more about the issue" maxLength={500} />
          </Form.Item>
        </Form>

        {/* Photos make a damage or wrong-item claim reviewable rather than a
            judgement call on wording alone. */}
        <div className="return-photos mb-3">
          <Text strong className="d-block mb-1">Add photos (optional)</Text>
          <Text type="secondary" className="d-block small mb-2">
            Up to 5 photos. These help us approve your request faster.
          </Text>
          <Image.PreviewGroup>
            <Upload
              listType="picture-card"
              fileList={uploadFileList}
              beforeUpload={(file) => handleUpload(file as unknown as File)}
              onRemove={(file) => {
                setReturnImages((prev) => prev.filter((_, i) => String(i) !== file.uid));
              }}
              accept="image/png,image/jpeg,image/webp"
            >
              {returnImages.length >= 5 ? null : (
                <div>
                  {uploading ? <SyncOutlined spin /> : <PlusOutlined />}
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              )}
            </Upload>
          </Image.PreviewGroup>
        </div>

        <Divider className="my-2" />
        <div className="d-flex justify-content-between refund-estimate-row">
          <Text strong>Estimated refund</Text>
          <Text strong>₹{returnEstimate(returnOrder).toLocaleString("en-IN")}</Text>
        </div>
      </Modal>
    </Card>
  );
};

export default MyOrders;
