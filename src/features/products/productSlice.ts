import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getProducts, getProductBySlug } from "../../services/productApi";
import type { Product, ProductFilters, ProductListResponse } from "../../types/product";

interface ProductState {
  list: Product[];
  total: number;
  pages: number;
  currentPage: number;
  /** List request in flight (product listing pages). */
  loading: boolean;
  /** True once a list request has finished — before that, an empty list means "not loaded yet", not "no products". */
  listLoaded: boolean;
  listRequestId: string | null;
  error: string | null;

  // ── Product detail page — tracked separately from the list ──
  selected: Product | null;
  detailStatus: "idle" | "loading" | "succeeded" | "failed";
  /** Only true when the API said 404; network/server errors are retryable. */
  detailNotFound: boolean;
  detailError: string | null;
  detailRequestId: string | null;
}

const initialState: ProductState = {
  list: [],
  total: 0,
  pages: 1,
  currentPage: 1,
  loading: false,
  listLoaded: false,
  listRequestId: null,
  error: null,
  selected: null,
  detailStatus: "idle",
  detailNotFound: false,
  detailError: null,
  detailRequestId: null,
};

export const fetchProducts = createAsyncThunk(
  "products/fetchAll",
  async (filters: ProductFilters = {}, { rejectWithValue }) => {
    try {
      return await getProducts(filters);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || "Failed to load products");
    }
  }
);

export const fetchProductBySlug = createAsyncThunk(
  "products/fetchBySlug",
  async (slug: string, { rejectWithValue }) => {
    try {
      return await getProductBySlug(slug);
    } catch (err: any) {
      const status = err.response?.status;
      return rejectWithValue({
        notFound: status === 404,
        message: status === 404
          ? "Product not found"
          : err.response?.data?.message || "We couldn't load this product. Please check your connection and try again.",
      });
    }
  }
);

const productSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearSelected: (state) => {
      state.selected = null;
      state.detailStatus = "idle";
      state.detailNotFound = false;
      state.detailError = null;
      state.detailRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.listRequestId = action.meta.requestId;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        // Ignore a slower, older request finishing after a newer one started
        if (action.meta.requestId !== state.listRequestId) return;
        state.loading = false;
        state.listLoaded = true;
        const data = action.payload as ProductListResponse;
        state.list = data.products;
        state.total = data.total;
        state.pages = data.pages;
        state.currentPage = data.page;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (action.meta.requestId !== state.listRequestId) return;
        state.loading = false;
        state.listLoaded = true;
        state.error = action.payload as string;
      })
      .addCase(fetchProductBySlug.pending, (state, action) => {
        state.detailStatus = "loading";
        state.detailNotFound = false;
        state.detailError = null;
        state.detailRequestId = action.meta.requestId;
      })
      .addCase(fetchProductBySlug.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.detailRequestId) return;
        state.selected = action.payload;
        state.detailStatus = "succeeded";
      })
      .addCase(fetchProductBySlug.rejected, (state, action) => {
        if (action.meta.requestId !== state.detailRequestId) return;
        const p = action.payload as { notFound?: boolean; message?: string } | undefined;
        state.detailStatus = "failed";
        state.detailNotFound = !!p?.notFound;
        state.detailError = p?.message || "Something went wrong";
      });
  },
});

export const { clearSelected } = productSlice.actions;
export default productSlice.reducer;
