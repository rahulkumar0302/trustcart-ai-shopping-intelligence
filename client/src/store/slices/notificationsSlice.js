import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api } from '../../services/api';

export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async (page = 1, { rejectWithValue }) => {
    try {
      const res = await api.get('/notifications', { params: { page, limit: 25 } });
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const markNotificationRead = createAsyncThunk('notifications/markRead', async (id) => {
  const res = await api.patch(`/notifications/${id}/read`);
  return res.data.data.notification;
});

export const markAllNotificationsRead = createAsyncThunk('notifications/markAllRead', async () => {
  await api.patch('/notifications/read-all');
  return true;
});

export const deleteNotification = createAsyncThunk('notifications/delete', async (id) => {
  await api.delete(`/notifications/${id}`);
  return id;
});

export const clearNotificationBatch = createAsyncThunk(
  'notifications/clearBatch',
  async (ids = []) => {
    await Promise.all(ids.map((id) => api.delete(`/notifications/${id}`)));
    return ids;
  }
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    unreadCount: 0,
    loading: false,
  },
  reducers: {
    clearNotifications(state) {
      state.items = [];
      state.unreadCount = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.loading = false;
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const idx = state.items.findIndex((n) => n._id === action.payload._id);
        if (idx >= 0) {
          const wasUnread = !state.items[idx].isRead;
          state.items[idx] = action.payload;
          if (wasUnread && state.unreadCount > 0) state.unreadCount -= 1;
        }
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, isRead: true }));
        state.unreadCount = 0;
      })
      .addCase(deleteNotification.fulfilled, (state, action) => {
        const target = state.items.find((n) => n._id === action.payload);
        if (target && !target.isRead && state.unreadCount > 0) {
          state.unreadCount -= 1;
        }
        state.items = state.items.filter((n) => n._id !== action.payload);
      })
      .addCase(clearNotificationBatch.fulfilled, (state, action) => {
        const removedSet = new Set(action.payload);
        state.items = state.items.filter((n) => !removedSet.has(n._id));
        state.unreadCount = state.items.filter((n) => !n.isRead).length;
      });
  },
});

export const { clearNotifications } = notificationsSlice.actions;
export default notificationsSlice.reducer;
