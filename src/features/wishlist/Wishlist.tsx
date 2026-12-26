import { colorName } from "../../utils/colorName";
import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Tag, Typography, Spin, message } from "antd";
import { HeartFilled, ShoppingCartOutlined } from "@ant-design/icons";
import { useAppDispatch, useWishlistSelector } from "../../hooks";
import { fetchWishlist, toggleWishlist } from "./wishlistSlice";
import { addToCart } from "../cart/cartSlice";
import { firstImageUrl } from "../../utils/media";
import EmptyState from "../../components/ui/EmptyState";

const { Text, Title } = Typography;

const Wishlist: React.FC = () => {
  const navigate  = useNavigate();
  const dispatch  = useAppDispatch();
  const { items, total, loading, loaded, toggling } = useWishlistSelector();

  // Always fetch fresh data when the page is opened
  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleRemove = (variantId: string) => {
    dispatch(toggleWishlist({ variantId, isWishlisted: true }))
      .then(() => message.success("Removed from wishlist"));
  };

  const handleAddToCart = (variantId: string) => {
    dispatch(addToCart({ variantId, quantity: 1 }))
      .unwrap()
      .then(() => message.success("Added to cart!"))
      .catch((err: string) => message.error(err || "Failed to add to cart"));
  };

  // Spinner until the first fetch finishes, so "empty" never flashes while loading
  if (loading || !loaded) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="wishlist-container container py-4">
      {items.length > 0 && <div className="d-flex align-items-center justify-content-between mb-4">
        <Title level={2} className="m-0">
          My Wishlist
          <Text type="secondary" className="ms-2 fs-6 fw-normal">
            ({total} item{total !== 1 ? "s" : ""})
          </Text>
        </Title>
      </div>}

      {!items.length ? (
        <EmptyState
          variant="wishlist"
          title="Your wishlist is empty"
          subtitle="Tap the heart on any product to save it here. We'll keep your favourites ready for whenever you are."
          primaryLabel="Discover Products"
          secondaryLabel="See Offers"
          secondaryTo="/offers"
        />
      ) : (
        <div className="row g-2 g-sm-3">
          {items.map((item) => {
            // Only render items with valid product + variant (orphaned ones filtered in slice)
            const v = item.variant!;
            const p = item.product!;
            const displayPrice = v.effectivePrice ?? v.sellingPrice;
            const hasDiscount  = (v.mrp ?? 0) > displayPrice;
            const isRemoving   = toggling === v._id;

            return (
              <div className="col-6 col-lg-4 col-xl-3" key={item._id}>
                <Card
                  className="h-100 wishlist-card"
                  bordered={false}
                  cover={
                    <div style={{ position: "relative" }}>
                      <img
                        src={firstImageUrl(v.media)}
                        alt={p.name}
                        style={{ width: "100%", height: 240, objectFit: "cover", cursor: "pointer" }}
                        onClick={() => navigate(`/products/${p.slug}`)}
                      />
                      {hasDiscount && (
                        <div
                          className="discount-badge"
                          style={{
                            position: "absolute", top: 8, left: 8, color: "#fff",
                            background: "linear-gradient(90deg, #ff0055, #ff00aa)",
                            padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700,
                          }}
                        >
                          {v.discount}% OFF
                        </div>
                      )}
                      <Button
                        type="text"
                        className="wishlist-btn"
                        style={{ position: "absolute", top: 8, right: 8, background: "white", borderRadius: "50%" }}
                        loading={isRemoving}
                        icon={<HeartFilled style={{ color: "#f209a2" }} />}
                        onClick={() => handleRemove(v._id)}
                      />
                    </div>
                  }
                  actions={[
                    <Button
                      key="cart"
                      type="primary"
                      icon={<ShoppingCartOutlined />}
                      disabled={!v.inStock}
                      onClick={() => handleAddToCart(v._id)}
                    >
                      {v.inStock ? "Add to Cart" : "Out of Stock"}
                    </Button>,
                  ]}
                >
                  <div
                    className="cursor-pointer"
                    onClick={() => navigate(`/products/${p.slug}`)}
                  >
                    <Text strong className="d-block wishlist-card-name" style={{ fontSize: 14 }}>
                      {p.name}
                    </Text>
                    <Text type="secondary" className="small d-block mb-1">
                      {v.size ? `${v.size} | ` : ""}{colorName(v.color)}
                    </Text>
                    {p.brand && <Tag className="mb-2">{p.brand}</Tag>}

                    <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                      <Text strong>₹{displayPrice.toLocaleString()}</Text>
                      {hasDiscount && (
                        <Text delete type="secondary" className="small">
                          ₹{v.mrp.toLocaleString()}
                        </Text>
                      )}
                      {v.discount > 0 && (
                        <Tag color="volcano" style={{ fontSize: 11 }}>{v.discount}% OFF</Tag>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
