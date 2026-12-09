import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../../services/api';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/wishlist');
    return res.data.data.items;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const addWishlistItem = createAsyncThunk('wishlist/add', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/wishlist', payload);
    return res.data.data.item;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateWishlistItem = createAsyncThunk(
  'wishlist/update',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/wishlist/${id}`, data);
      return res.data.data.item;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeWishlistItem = createAsyncThunk('wishlist/remove', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/wishlist/${id}`);
    return id;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearWishlist(state) {
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(addWishlistItem.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
        else state.items.unshift(action.payload);
      })
      .addCase(updateWishlistItem.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(removeWishlistItem.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i._id !== action.payload);
      });
  },
});

export const { clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
