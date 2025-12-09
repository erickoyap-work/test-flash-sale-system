import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { FlashSaleItemStatus, TransactionStatus } from "../../enum";

export interface Product {
  id: string;
  name: string;
  image: string;
  price: number;
  salePrice: number;
  quantity: number;
  status: string;
  timeEnd: string;
}

interface ProductState {
  flashSaleProduct: Product | null;
  timeLeft: number;
  purchaseStatus: string;
  flashSaleItemStatus: string;
  discount: number;
  isLoading: boolean;
  error: string | null;
}

const initialState: ProductState = {
  flashSaleProduct: null,
  timeLeft: 10,
  purchaseStatus: TransactionStatus.NONE,
  flashSaleItemStatus: FlashSaleItemStatus.UPCOMING,
  discount: 0,
  isLoading: false,
  error: null,
};

export const productSlice = createSlice({
  name: "product",
  initialState,
  reducers: {
    setFlashSaleProduct: (state, action: PayloadAction<Product>) => {
      state.flashSaleProduct = action.payload;
      state.flashSaleItemStatus = action.payload.status;
      
      // Calculate time left
      const endTime = new Date(action.payload.timeEnd).getTime();
      const now = new Date().getTime();
      state.timeLeft = Math.floor((endTime - now) / 1000);
      
      // Calculate discount
      state.discount = Math.round((1 - (action.payload.salePrice / action.payload.price)) * 100);
      
      state.isLoading = false;
      state.error = null;
    },

    setPurchaseStatus: (state, action: PayloadAction<typeof TransactionStatus[keyof typeof TransactionStatus]>) => {
      state.purchaseStatus = action.payload;
    },
    
    setTimeLeft: (state, action: PayloadAction<number>) => {
      state.timeLeft = action.payload;
    },
    
    decrementTimeLeft: (state) => {
      if (state.timeLeft > 0) {
        state.timeLeft -= 1;
      }
    },
    
    setFlashSaleItemStatus: (state, action: PayloadAction<string>) => {
      state.flashSaleItemStatus = action.payload;
    },
    
    setDiscount: (state, action: PayloadAction<number>) => {
      state.discount = action.payload;
    },
    
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    
    updateQuantity: (state, action: PayloadAction<number>) => {
      if (state.flashSaleProduct) {
        state.flashSaleProduct.quantity = action.payload;
      }
    },

    resetProduct: (_: any) => {
      return initialState;
    },
  },
});

export const {
  setFlashSaleProduct,
  setPurchaseStatus,
  setTimeLeft,
  decrementTimeLeft,
  setFlashSaleItemStatus,
  setDiscount,
  setLoading,
  setError,
  updateQuantity,
  resetProduct,
} = productSlice.actions;

export default productSlice.reducer;