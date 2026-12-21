import React, { useEffect, useState } from "react";
import { ProductCardSkeleton } from "../../../components/ui/LoadingSkeletons";
import { Button } from "antd";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import { getProducts } from "../../../services/productApi";
import type { Product } from "../../../types/product";
import ProductCard from "../ProductCard";

const TrendingProducts: React.FC = () => {
  const navigate = useNavigate();
  // Own data, not the shared product list: that list holds whatever the
  // customer last browsed (a category, a search) and isn't "trending".
  const [trending, setTrending] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Best sellers of the last 30 days (by units sold), topped up with newest.
  useEffect(() => {
    let alive = true;
    getProducts({ sortBy: "trending", limit: 4 })
      .then((res) => alive && setTrending(res.products.slice(0, 4)))
      .catch(() => alive && setTrending([]))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  return (
    <section className="trending-section">
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <Button className="best-seller-btn">
            <Icon icon="wpf:like" width="24" height="24" /> Best Sellers
          </Button>
          <h1 className="special-font-cls mt-2">Trending Now</h1>
          <p className="text-center pb-0 mb-0" style={{ color: "#64748B" }}>
            Most loved pieces by our customers
          </p>
        </div>
        <Button className="veiw-all-btn" onClick={() => navigate("/products")}>
          View All{" "}
          <Icon icon="material-symbols:arrow-right-alt-rounded" width="24" height="24" />
        </Button>
      </div>

      <div className="row g-2 g-sm-3 g-md-4">
        {loading
          ? [1, 2, 3, 4].map((i) => (
              <div key={i} className="col-6 col-md-4 col-lg-3">
                <ProductCardSkeleton />
              </div>
            ))
          : trending.map((product) => (
              <div key={product._id} className="col-6 col-md-4 col-lg-3">
                <ProductCard product={product} />
              </div>
            ))}
      </div>
    </section>
  );
};

export default TrendingProducts;
