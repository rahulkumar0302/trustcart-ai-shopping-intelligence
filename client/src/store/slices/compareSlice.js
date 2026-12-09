import { createSlice } from '@reduxjs/toolkit';

const savedCompare = (() => {
  try {
    return JSON.parse(localStorage.getItem('trustcart_compare') || '[]');
  } catch {
    return [];
  }
})();

const compareSlice = createSlice({
  name: 'compare',
  initialState: {
    items: Array.isArray(savedCompare) ? savedCompare.slice(0, 4) : [],
  },
  reducers: {
    toggleCompareProduct(state, action) {
      const prod = action.payload;
      const exists = state.items.some((p) => p._id === prod._id);
      if (exists) {
        state.items = state.items.filter((p) => p._id !== prod._id);
      } else if (state.items.length < 4) {
        state.items.push({
          _id: prod._id,
          name: prod.name,
          brand: prod.brand,
          currentPrice: prod.currentPrice,
          images: prod.images,
          categoryName: prod.categoryName,
          averageRating: prod.averageRating,
        });
      }
      localStorage.setItem('trustcart_compare', JSON.stringify(state.items));
    },
    removeCompareProduct(state, action) {
      state.items = state.items.filter((p) => p._id !== action.payload);
      localStorage.setItem('trustcart_compare', JSON.stringify(state.items));
    },
    clearCompare(state) {
      state.items = [];
      localStorage.removeItem('trustcart_compare');
    },
  },
});

export const { toggleCompareProduct, removeCompareProduct, clearCompare } = compareSlice.actions;
export default compareSlice.reducer;
