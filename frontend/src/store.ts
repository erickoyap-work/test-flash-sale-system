import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./lib/reducers/authSlice";
import productReducer from "./lib/reducers/productSlice";

// TODO: register new reducer for flash sale

export const store = configureStore({
  reducer: {
    auth: authReducer,
    product: productReducer
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
