import { colorName } from "../../utils/colorName";
import OfferIcon from "../../components/ui/OfferIcon";
import EmptyState from "../../components/ui/EmptyState";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Card, Typography, Button, Input, Row, Col,
  Divider, message, Alert, Spin, Tag, Progress, Modal,
} from "antd";
import { DeleteOutlined, CheckCircleOutlined, CloseCircleOutlined, GiftOutlined } from "@ant-design/icons";
import { useAppDispatch, useAuthSelector, useCartSelector, useWishlistSelector } from "../../hooks";
import { toggleWishlist } from "../wishlist/wishlistSlice";
import { updateQty, removeFromCart, clearCart, setCoupon, clearCoupon } from "./cartSlice";
import { validateCoupon } from "../../services/couponApi";
import type { AppliedCoupon } from "../../types/coupon";
import AvailableCoupons from "./AvailableCoupons";
import { firstImageUrl } from "../../utils/media";
import { useStoreConfig, shippingFor, amountToFreeShipping } from "../../hooks/useStoreConfig";

const { Title, Text } = Typography;

const CartPage: React.FC = () => {
  const navigate   = useNavigate();
  const location   = useLocation();
  const { user }   = useAuthSelector();
  const dispatch   = useAppDispatch();
  const { items, subtotal, totalItems, loading, loaded, mutating, promoDiscount = 0, appliedPromos = [] } = useCartSelector();
  const storeConfig = useStoreConfig();

  const [couponCode, setCouponCode]         = useState("");
  const [couponLoading, setCouponLoading]   = useState(false);
  const [couponError, setCouponError]       = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon]   = useState<AppliedCoupon | null>(null);
  const [couponsOpen, setCouponsOpen]       = useState(false);

  // Mirrors the server: BOGO first, then coupon; tax on the post-discount amount;
  // standard delivery free once orderValue reaches the admin threshold.
  const orderValue   = Math.max(0, subtotal - promoDiscount);
  const couponSaving = appliedCoupon?.discountAmount ?? 0;
  const shipping     = shippingFor(storeConfig, "standard", orderValue);
  const tax          = Math.round(Math.max(0, orderValue - couponSaving) * 0.08);
  const total        = Math.max(0, orderValue - couponSaving) + shipping + tax;
  const toFreeShip   = amountToFreeShipping(storeConfig, orderValue);
  const freeShipAt   = storeConfig?.shipping.freeShippingThreshold ?? 0;

  const handleUpdateQty = (variantId: string, val: number) => {
    if (val < 1) return;
    dispatch(updateQty({ variantId, quantity: val }));
  };

  const { wishlistedIds } = useWishlistSelector();
  const [pendingRemove, setPendingRemove] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);

  // Already in the wishlist? Nothing to ask, just remove it from the bag.
  const handleRemove = (variantId: string) => {
    if (wishlistedIds.includes(variantId)) return removeOnly(variantId);
    setPendingRemove(variantId);
  };

  const removeOnly = (variantId: string) => {
    setPendingRemove(null);
    dispatch(removeFromCart(variantId)).then(() => message.success("Item removed"));
  };

  const moveToWishlist = async (variantId: string) => {
    setMoving(true);
    try {
      await dispatch(toggleWishlist({ variantId, isWishlisted: false })).unwrap();
      await dispatch(removeFromCart(variantId));
      message.success("Moved to wishlist");
    } catch (err) {
      message.error(typeof err === "string" ? err : "Could not move to wishlist");
    } finally {
      setMoving(false);
      setPendingRemove(null);
    }
    // If a coupon was applied, its validity may change — clear it so user re-validates
    if (appliedCoupon) {
      setAppliedCoupon(null);
      setCouponCode("");
    }
  };

  // Shared apply logic — called by both the inline input and the coupons drawer
  const applyCode = async (code: string) => {
    setCouponLoading(true);
    setCouponError(null);
    try {
      const result = await validateCoupon(code.trim().toUpperCase(), orderValue);
      setAppliedCoupon(result);
      setCouponCode(result.code);
      // Persist to the cart slice so the checkout flow can apply the same coupon.
      dispatch(setCoupon({ code: result.code, discount: result.discountAmount }));
      message.success(`Coupon applied! You save ₹${result.discountAmount.toLocaleString()}`);
    } catch (err: any) {
      setCouponError(err.response?.data?.message || "Invalid or expired coupon");
      setAppliedCoupon(null);
      throw err; // re-throw so the drawer can handle loading state
    } finally {
      setCouponLoading(false);
    }
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;
    applyCode(couponCode);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError(null);
    dispatch(clearCoupon());
  };

  // Signed out: ask them to sign in instead of showing an empty cart
  if (!user) {
    return (
      <div className="container py-4">
        <EmptyState
          variant="cart"
          title="Sign in to see your bag"
          subtitle="Your bag is saved to your account, so it follows you on every device. Sign in or create an account to start shopping."
          primaryLabel="Sign in"
          primaryTo="/login"
          primaryState={{ from: location }}
          secondaryLabel="Create account"
          secondaryTo="/register"
        />
      </div>
    );
  }

  // Spinner only before the first load. Later refreshes (e.g. coming back to
  // this page) keep showing the cart already in memory and update it quietly.
  if (loading && !loaded) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="container py-4">
        <EmptyState
          variant="cart"
          title="Your bag is feeling light"
          subtitle="Looks like you haven't added anything yet. Explore our latest ethnic collections and find something you love."
          primaryLabel="Start Shopping"
          secondaryLabel="View Wishlist"
          secondaryTo="/wishlist"
        />
      </div>
    );
  }

  return (
    <div className="cart-page-wrapper py-4">
      <div className="container">
        <Title level={2} className="page-header mb-4">
          Shopping Cart
          <Text type="secondary" className="ms-2 fs-6 fw-normal">
            ({totalItems} item{totalItems !== 1 ? "s" : ""})
          </Text>
        </Title>

        <Row gutter={24}>
          {/* ── Cart Items ── */}
          <Col xs={24} lg={16}>
            {items.map((item) => {
              const v   = item.variant;
              const pid = v._id;

              return (
                <Card key={pid} className="cart-item-card mb-3" bordered={false}>
                  <div className="cart-item-top">
                    <img
                      className="cart-item-img"
                      src={firstImageUrl(v.media)}
                      alt={item.product.name}
                      onClick={() => navigate(`/products/${item.product.slug}`)}
                    />

                    <div className="item-details">
                      <div className="item-head">
                        <Text
                          strong className="item-name"
                          onClick={() => navigate(`/products/${item.product.slug}`)}
                        >
                          {item.product.name}
                        </Text>
                        <Button
                          type="text" danger size="small" icon={<DeleteOutlined />}
                          className="item-remove" disabled={mutating}
                          aria-label="Remove item"
                          onClick={() => handleRemove(pid)}
                        />
                      </div>

                      <div className="item-meta">
                        {v.size && <span>Size: <b>{v.size}</b></span>}
                        <span>Color: <b>{colorName(v.color)}</b></span>
                      </div>

                      <div className="item-price">
                        <span className="now">₹{v.effectivePrice.toLocaleString()}</span>
                        {v.mrp > v.effectivePrice && (
                          <>
                            <span className="mrp">₹{v.mrp.toLocaleString()}</span>
                            <span className="off">{Math.round(((v.mrp - v.effectivePrice) / v.mrp) * 100)}% off</span>
                          </>
                        )}
                      </div>

                      {(v.appliedOffer || item.bogoOffer || !v.inStock) && (
                        <div className="item-tags">
                          {v.appliedOffer && <Tag color="volcano" className="m-0">{v.appliedOffer.title}</Tag>}
                          {item.bogoOffer && (
                            <Tag color="magenta" className="m-0"><OfferIcon icon={item.bogoOffer.icon} iconUrl={item.bogoOffer.iconUrl} /> {item.bogoOffer.label}</Tag>
                          )}
                          {!v.inStock && <Tag color="warning" className="m-0">Out of Stock</Tag>}
                        </div>
                      )}
                    </div>
                  </div>

                  {(item.bonusQty ?? 0) > 0 ? (
                    <div className="bogo-bonus-note">
                      <OfferIcon icon={item.bogoOffer?.icon} iconUrl={item.bogoOffer?.iconUrl} />
                      <span>
                        <strong>+{item.bonusQty} FREE</strong> added. Pay for {item.quantity}, get {item.quantity + (item.bonusQty ?? 0)}.
                      </span>
                    </div>
                  ) : (item.freeQty ?? 0) > 0 && (
                    <div className="bogo-bonus-note">
                      <OfferIcon icon={item.bogoOffer?.icon} iconUrl={item.bogoOffer?.iconUrl} />
                      <span><strong>{item.freeQty} free</strong> with {item.bogoOffer?.title || "offer"}</span>
                    </div>
                  )}

                  <div className="cart-item-footer">
                    <div className="qty-control">
                      <button
                        className="qty-btn"
                        aria-label="Decrease quantity"
                        disabled={mutating || item.quantity <= 1}
                        onClick={() => handleUpdateQty(pid, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="qty-display">{item.quantity}</span>
                      <button
                        className="qty-btn"
                        aria-label="Increase quantity"
                        disabled={mutating || item.quantity >= v.available}
                        onClick={() => handleUpdateQty(pid, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <div className="line-total">
                      <small>Item total</small>
                      <strong>₹{item.lineTotal.toLocaleString()}</strong>
                      {v.offerSaving > 0 && <span className="saved">You save ₹{v.offerSaving.toLocaleString()}</span>}
                    </div>
                  </div>
                </Card>
              );
            })}

            {/* <Button danger type="text" disabled={mutating} onClick={() => dispatch(clearCart())}>
              Clear Cart
            </Button> */}
          </Col>

          {/* ── Order Summary ── */}
          <Col xs={24} lg={8}>
            <Card className="summary-card" bordered={false}>
              <Title level={4} className="mb-4">Order Summary</Title>

              {/* ── Coupon section ── */}
              <div className="coupon-section mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <Text strong>Have a coupon?</Text>
                  <Button
                    type="link"
                    size="small"
                    icon={<GiftOutlined />}
                    style={{ padding: 0, fontSize: 12 }}
                    onClick={() => setCouponsOpen(true)}
                  >
                    View offers
                  </Button>
                </div>

                {appliedCoupon ? (
                  <div className="applied-coupon">
                    <span className="applied-coupon__icon"><CheckCircleOutlined /></span>
                    <div className="applied-coupon__body">
                      <span className="applied-coupon__code">{appliedCoupon.code}</span>
                      <span className="applied-coupon__save">
                        You save ₹{appliedCoupon.discountAmount.toLocaleString()}
                      </span>
                    </div>
                    <Button
                      type="text" size="small"
                      className="applied-coupon__remove"
                      aria-label="Remove coupon"
                      icon={<CloseCircleOutlined />}
                      onClick={handleRemoveCoupon}
                    />
                  </div>
                ) : (
                  <>
                    <div className="d-flex gap-2">
                      <Input
                        placeholder="Enter coupon code"
                        value={couponCode}
                        onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponError(null); }}
                        onPressEnter={handleApplyCoupon}
                        className="custom-input"
                        style={{ textTransform: "uppercase" }}
                      />
                      <Button
                        className="apply-btn"
                        loading={couponLoading}
                        disabled={!couponCode.trim()}
                        onClick={handleApplyCoupon}
                      >
                        Apply
                      </Button>
                    </div>
                    {couponError && (
                      <Text type="danger" className="small d-block mt-1">{couponError}</Text>
                    )}
                  </>
                )}
              </div>

              {/* ── Free-delivery progress ── */}
              {storeConfig?.shipping.freeShippingEnabled && freeShipAt > 0 && (
                <div className="mb-4 p-3" style={{ background: toFreeShip > 0 ? "#fff7e6" : "#f6ffed", borderRadius: 8 }}>
                  <Text className="small d-block mb-1">
                    {toFreeShip > 0
                      ? <>Add <strong>₹{toFreeShip.toLocaleString("en-IN")}</strong> more for <strong>FREE delivery</strong></>
                      : <>🎉 You've unlocked <strong>FREE delivery</strong></>}
                  </Text>
                  <Progress
                    percent={Math.min(100, Math.round((orderValue / freeShipAt) * 100))}
                    showInfo={false}
                    size="small"
                    strokeColor={toFreeShip > 0 ? "#fa8c16" : "#52c41a"}
                  />
                </div>
              )}

              {/* ── Price breakdown ── */}
              <div className="price-breakdown">
                <div className="d-flex justify-content-between mb-2">
                  <Text type="secondary">Subtotal</Text>
                  <Text strong>₹{subtotal.toLocaleString()}</Text>
                </div>

                {appliedPromos.map((p) => (
                  <div key={p._id} className="d-flex justify-content-between mb-2">
                    <Text type="secondary">{p.label}{p.title ? ` · ${p.title}` : ""}</Text>
                    <Text type="success">− ₹{p.saving.toLocaleString()}</Text>
                  </div>
                ))}

                {couponSaving > 0 && (
                  <div className="d-flex justify-content-between mb-2">
                    <Text type="secondary">Coupon ({appliedCoupon!.code})</Text>
                    <Text type="success">− ₹{couponSaving.toLocaleString()}</Text>
                  </div>
                )}

                <div className="d-flex justify-content-between mb-2">
                  <Text type="secondary">Shipping (standard)</Text>
                  {shipping > 0
                    ? <Text strong>₹{shipping.toLocaleString()}</Text>
                    : <Text type="success">FREE</Text>}
                </div>
                <div className="d-flex justify-content-between mb-4">
                  <Text type="secondary">Tax (8%)</Text>
                  <Text strong>₹{tax.toLocaleString()}</Text>
                </div>

                <Divider className="my-3" />

                <div className="d-flex justify-content-between mb-4">
                  <Text strong className="fs-6">Total</Text>
                  <Text strong className="fs-6">₹{total.toLocaleString()}</Text>
                </div>

                {couponSaving + promoDiscount > 0 && (
                  <Alert
                    type="success"
                    showIcon
                    className="mb-3"
                    message={<span>You're saving <strong>₹{(couponSaving + promoDiscount).toLocaleString()}</strong> on this order!</span>}
                  />
                )}

                <Button
                  type="primary" block className="checkout-btn"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </div>

      <AvailableCoupons
        open={couponsOpen}
        onClose={() => setCouponsOpen(false)}
        cartSubtotal={orderValue}
        appliedCoupon={appliedCoupon}
        onApply={applyCode}
      />
      <Modal
        open={!!pendingRemove}
        title="Remove from bag?"
        centered
        onCancel={() => !moving && setPendingRemove(null)}
        footer={[
          <Button key="remove" disabled={moving} onClick={() => pendingRemove && removeOnly(pendingRemove)}>
            Just remove
          </Button>,
          <Button key="move" type="primary" loading={moving} onClick={() => pendingRemove && moveToWishlist(pendingRemove)}>
            Move to wishlist
          </Button>,
        ]}
      >
        Want to save this item to your wishlist so you can buy it later?
      </Modal>
    </div>
  );
};

export default CartPage;
