import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/auth/authSlice";
import cartReducer from "./features/cart/cartSlice";
import wishlistReducer from "./features/wishlist/wishlistSlice";
import productReducer from "./features/products/productSlice";
import { contentApi } from "./services/contentApi";

export const store = configureStore({
  reducer: {
    auth:       authReducer,
    cart:       cartReducer,
    wishlist:   wishlistReducer,
    products:   productReducer,
    // Cached storefront content (banners, categories, offers, pages, FAQs),
    // kept fresh by <ContentSync />
    [contentApi.reducerPath]: contentApi.reducer,
  },
  middleware: (getDefault) => getDefault().concat(contentApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
