import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Row, Col, Typography, Spin } from "antd";
import { useAppDispatch, useAuthSelector, useWishlistSelector } from "../../hooks";
import { fetchWishlist } from "./wishlistSlice";
import ProductCard from "../products/ProductCard";
import type { Product } from "../../types/product";
import EmptyState from "../../components/ui/EmptyState";

const { Text, Title } = Typography;

const Wishlist: React.FC = () => {
  const location  = useLocation();
  const { user }  = useAuthSelector();
  const dispatch  = useAppDispatch();
  const { items, total, loaded } = useWishlistSelector();

  // Always fetch fresh data when the page is opened
  useEffect(() => {
    if (user) dispatch(fetchWishlist());
  }, [dispatch, user]);

  // Signed out: ask them to sign in instead of showing an empty wishlist
  if (!user) {
    return (
      <div className="container py-4">
        <EmptyState
          variant="wishlist"
          title="Sign in to see your wishlist"
          subtitle="Save the pieces you love and find them here on any device. Sign in or create an account to get started."
          primaryLabel="Sign in"
          primaryTo="/login"
          primaryState={{ from: location }}
          secondaryLabel="Create account"
          secondaryTo="/register"
        />
      </div>
    );
  }

  // Spinner only until the first fetch finishes, so "empty" never flashes. On
  // later visits the saved list shows instantly while it refreshes quietly.
  if (!loaded) {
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
        // Same ProductCard as the product listing, so cards are identical in
        // height and style. The saved variant is shown and added to cart as-is.
        <Row gutter={[{ xs: 12, sm: 16, md: 24 }, { xs: 16, sm: 20, md: 24 }]}>
          {items.map((item) => {
            const product = {
              ...item.product!,
              variants: [item.variant!],
            } as unknown as Product;
            return (
              <Col key={item._id} xs={12} sm={12} md={8} xl={6}>
                <ProductCard product={product} variantLocked />
              </Col>
            );
          })}
        </Row>
      )}
    </div>
  );
};

export default Wishlist;
