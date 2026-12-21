import { useEffect } from "react";
import { ImageSkeleton } from "../../../components/ui/LoadingSkeletons";
import { Icon } from "@iconify/react";
import { Row, Col, Card, Button } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchCategories } from "../../category/categorySlice";
import type { RootState, AppDispatch } from "../../../store";
import CategoryWave from "./CategoryWave";
import EthnicGradientTitle from "../../../assets/svg/Ethnic Fashion.svg";

const OVERLAY =
  "linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.75) 100%)";

const CategoryCards = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { tree, loading } = useSelector((state: RootState) => state.categories);

  useEffect(() => {
    if (tree.length === 0) dispatch(fetchCategories());
  }, [dispatch, tree.length]);

  // Every active top-level category — the header menu shows only a few.
  const topLevel = tree;

  return (
    <>
      <div className="row d-flex flex-column align-items-center text-center py-4 g-2">
        <Button
          type="primary"
          size="large"
          shape="round"
          className="btnPrimary shop-by-category-btn"
          style={{ maxWidth: "200px" }}
        >
          <Icon icon="iconamoon:trend-up-light" width="24" height="24" /> Shop by
          Category
        </Button>
        <h1 className="fw-600 text-center special-font-cls">Find Your Perfect</h1>
        <img
          src={EthnicGradientTitle}
          alt="EthnicGradientTitle"
          style={{ width: "350px", maxWidth: "100%" }}
          className="ethnic-gradient-title"
        />
        <p className="text-center" style={{ color: "#64748B" }}>
          Explore our curated collections of traditional and contemporary fashion
        </p>
      </div>

      {loading && topLevel.length === 0 ? (
        <div className="d-flex gap-4 justify-content-center overflow-hidden py-4">
          {[1, 2, 3].map((i) => (
            <ImageSkeleton key={i} height={380} radius={20} style={{ width: 280, flexShrink: 0 }} />
          ))}
        </div>
      ) : (
        <CategoryWave
          categories={topLevel}
          onOpen={(slug) => navigate(`/products?category=${slug}`)}
        />
      )}
    </>
  );
};

export default CategoryCards;
