import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import productsReducer from './slices/productsSlice';
import wishlistReducer from './slices/wishlistSlice';
import notificationsReducer from './slices/notificationsSlice';
import compareReducer from './slices/compareSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    products: productsReducer,
    wishlist: wishlistReducer,
    notifications: notificationsReducer,
    compare: compareReducer,
    ui: uiReducer,
  },
});
