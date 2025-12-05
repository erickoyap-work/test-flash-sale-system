import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./lib/auth/authSlice";
import logoutReducer from "./lib/ui/logoutSlice";

// TODO: register new reducer for flash sale

export const store = configureStore({
  reducer: {
    auth: authReducer,
    logout: logoutReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
