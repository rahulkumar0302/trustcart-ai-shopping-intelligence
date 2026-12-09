import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../../services/api';

export const fetchProviders = createAsyncThunk('auth/fetchProviders', async () => {
  const res = await api.get('/auth/providers');
  return res.data.data;
});

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('trustcart_token');
    if (!token) return null;
    try {
      const res = await api.get('/auth/me');
      return res.data.data.user;
    } catch (err) {
      localStorage.removeItem('trustcart_token');
      return rejectWithValue(err.message);
    }
  }
);

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials);
    localStorage.setItem('trustcart_token', res.data.data.token);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('trustcart_token', res.data.data.token);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.patch('/auth/profile', payload);
    return res.data.data.user;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: localStorage.getItem('trustcart_token') || null,
    initialized: false,
    justLoggedOut: false,
    loading: false,
    error: null,
    providers: {
      googleOAuthEnabled: false,
      emailNotificationsEnabled: false,
      geminiConfigured: false,
    },
  },
  reducers: {
    setTokenAndSync(state, action) {
      state.token = action.payload;
      state.justLoggedOut = false;
      localStorage.setItem('trustcart_token', action.payload);
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      state.justLoggedOut = true;
      localStorage.removeItem('trustcart_token');
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProviders.fulfilled, (state, action) => {
        state.providers = action.payload;
      })
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
        state.justLoggedOut = false;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
        state.justLoggedOut = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { logout, clearAuthError, setTokenAndSync } = authSlice.actions;
export default authSlice.reducer;
