import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '@/lib/api';
import { 
  convertPricesToArabic, 
  convertPricesToEnglish, 
  englishToArabic, 
  arabicToEnglish,
  convertFlatPricesToNested,
  convertNestedPricesToFlat,
  SubscriptionPrice
} from '@/utils/subscriptionTypes';

interface Discount {
  type: 'amount' | 'percentage';
  value: number;
  reason?: string;
}

interface Subscriber {
  id: string;
  name: string;
  phone: string;
  email: string;
  subscriptionType: string;
  trainingType: string;
  price: number;
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: string;
  avatar?: string;
  notes?: string;
  discount?: Discount | null;
  discountAmount?: number;
  finalPrice?: number;
  discountInfo?: {
    hasDiscount: boolean;
    type: string | null;
    value: number | null;
    amount: number;
    reason: string | null;
  };
  createdAt?: string;
  updatedAt?: string;
}

interface SubscribersState {
  subscribers: Subscriber[];
  stats: {
    total: number;
    active: number;
    expired: number;
    pending: number;
    expiringSoon: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  loading: boolean;
  error: string | null;
  subscriptionPrices: Record<string, { normal: number; vip: number; isActive: boolean }>;
}

const initialState: SubscribersState = {
  subscribers: [],
  stats: {
    total: 0,
    active: 0,
    expired: 0,
    pending: 0,
    expiringSoon: 0,
  },
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  loading: false,
  error: null,
  subscriptionPrices: {
    'يومي': { normal: 0, vip: 0, isActive: false },
    'شهري': { normal: 50000, vip: 70000, isActive: true },
    '3 أشهر': { normal: 140000, vip: 200000, isActive: true },
    '6 أشهر': { normal: 270000, vip: 390000, isActive: true },
    'سنة': { normal: 500000, vip: 720000, isActive: true },
  },
};

// Async Thunks
export const fetchSubscribers = createAsyncThunk(
  'subscribers/fetchSubscribers',
  async (params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    subscriptionType?: string;
    trainingType?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}, { rejectWithValue }) => {
    try {
      // Convert subscriptionType from Arabic (frontend) to English (backend) if provided
      const paramsToSend = {
        ...params,
        subscriptionType: params.subscriptionType ? arabicToEnglish(params.subscriptionType) : params.subscriptionType,
      };
      
      const response = await api.getSubscribers(paramsToSend);
      
      if (response.success && response.data) {
        // Ensure we have the correct structure
        const data = response.data;
        
        // If data has subscribers directly, use it
        if (data.subscribers) {
          return {
            subscribers: data.subscribers || [],
            pagination: data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 },
            stats: data.stats || { total: 0, active: 0, expired: 0, pending: 0, expiringSoon: 0 },
          };
        }
        
        // Otherwise return the data as is
        return data;
      }
      
      return rejectWithValue(response.error?.message || 'Failed to fetch subscribers');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch subscribers');
    }
  }
);

export const fetchSubscriber = createAsyncThunk(
  'subscribers/fetchSubscriber',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.getSubscriber(id);
      if (response.success && response.data) {
        // Convert MongoDB _id to id
        // subscriptionType should already be in Arabic from backend
        const subscriber = {
          ...response.data,
          id: response.data._id || response.data.id,
          subscriptionType: response.data.subscriptionType, // Backend returns Arabic
          daysRemaining: response.data.daysRemaining || 0,
        };
        return subscriber;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch subscriber');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch subscriber');
    }
  }
);

export const createSubscriber = createAsyncThunk(
  'subscribers/createSubscriber',
  async (data: Partial<Subscriber>, { rejectWithValue }) => {
    try {
      // Backend expects subscriptionType in Arabic, so send as is
      const dataToSend = {
        ...data,
        subscriptionType: data.subscriptionType, // Send Arabic to backend
      };
      
      const response = await api.createSubscriber(dataToSend);
      if (response.success && response.data) {
        // Convert MongoDB _id to id
        // subscriptionType should already be in Arabic from backend
        const subscriber = {
          ...response.data,
          id: response.data._id || response.data.id,
          subscriptionType: response.data.subscriptionType || data.subscriptionType, // Backend returns Arabic
          daysRemaining: response.data.daysRemaining || 0,
        };
        return subscriber;
      }
      // Handle validation errors with detailed messages
      const errorMessage = response.error?.message || 'Failed to create subscriber';
      return rejectWithValue(errorMessage);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create subscriber');
    }
  }
);

export const updateSubscriber = createAsyncThunk(
  'subscribers/updateSubscriber',
  async ({ id, data }: { id: string; data: Partial<Subscriber> }, { rejectWithValue }) => {
    try {
      // Backend expects subscriptionType in Arabic, so send as is
      const dataToSend = {
        ...data,
        subscriptionType: data.subscriptionType, // Send Arabic to backend
      };
      
      const response = await api.updateSubscriber(id, dataToSend);
      if (response.success && response.data) {
        // Convert MongoDB _id to id
        // subscriptionType should already be in Arabic from backend
        const subscriber = {
          ...response.data,
          id: response.data._id || response.data.id || id,
          subscriptionType: response.data.subscriptionType || data.subscriptionType, // Backend returns Arabic
          daysRemaining: response.data.daysRemaining || 0,
        };
        return subscriber;
      }
      return rejectWithValue(response.error?.message || 'Failed to update subscriber');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update subscriber');
    }
  }
);

export const deleteSubscriber = createAsyncThunk(
  'subscribers/deleteSubscriber',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.deleteSubscriber(id);
      if (response.success) {
        return id;
      }
      return rejectWithValue(response.error?.message || 'Failed to delete subscriber');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete subscriber');
    }
  }
);

export const updateSubscriberStatus = createAsyncThunk(
  'subscribers/updateSubscriberStatus',
  async ({ id, status }: { id: string; status: string }, { rejectWithValue }) => {
    try {
      const response = await api.updateSubscriberStatus(id, status);
      if (response.success && response.data) {
        // Convert MongoDB _id to id
        const subscriber = {
          ...response.data,
          id: response.data._id || response.data.id || id,
          daysRemaining: response.data.daysRemaining || 0,
        };
        return subscriber;
      }
      return rejectWithValue(response.error?.message || 'Failed to update status');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update status');
    }
  }
);

export const sendSubscriberNotification = createAsyncThunk(
  'subscribers/sendNotification',
  async ({ id, message, method }: { id: string; message: string; method: 'whatsapp' | 'sms' | 'email' }, { rejectWithValue }) => {
    try {
      const response = await api.sendSubscriberNotification(id, message, method);
      if (response.success) {
        return { id, message: 'Notification sent successfully' };
      }
      return rejectWithValue(response.error?.message || 'Failed to send notification');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to send notification');
    }
  }
);

export const fetchSubscriptionPrices = createAsyncThunk(
  'subscribers/fetchSubscriptionPrices',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.getSubscriptionPrices();
      if (response.success && response.data) {
        // Check if data is in new structure or old structure
        const firstValue = Object.values(response.data)[0];
        if (firstValue && typeof firstValue === 'object' && 'normal' in firstValue) {
          // New structure: { daily: { normal, vip, isActive } }
          return convertPricesToArabic(response.data as Record<string, SubscriptionPrice>);
        } else {
          // Old structure: { daily: 5000, daily_VIP: 7000 }
          // Convert to nested structure first, then convert keys
          const flatData = response.data as Record<string, number>;
          const nested = convertFlatPricesToNested(flatData);
          return convertPricesToArabic(nested);
        }
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch prices');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch prices');
    }
  }
);

export const updateSubscriptionPrices = createAsyncThunk(
  'subscribers/updateSubscriptionPrices',
  async (prices: Record<string, { normal: number; vip: number; isActive: boolean }>, { rejectWithValue }) => {
    try {
      // Convert Arabic keys from frontend to English keys for backend
      const englishPrices = convertPricesToEnglish(prices);
      const response = await api.updateSubscriptionPrices(englishPrices);
      if (response.success && response.data) {
        // Check if response is in new structure or old structure
        const firstValue = Object.values(response.data)[0];
        if (firstValue && typeof firstValue === 'object' && 'normal' in firstValue) {
          // New structure: { daily: { normal, vip, isActive } }
          return convertPricesToArabic(response.data as Record<string, SubscriptionPrice>);
        } else {
          // Old structure: { daily: 5000, daily_VIP: 7000 }
          // Convert to nested structure first, then convert keys
          const flatData = response.data as Record<string, number>;
          const nested = convertFlatPricesToNested(flatData);
          return convertPricesToArabic(nested);
        }
      }
      return rejectWithValue(response.error?.message || 'Failed to update prices');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update prices');
    }
  }
);

export const renewSubscription = createAsyncThunk(
  'subscribers/renewSubscription',
  async ({ id, data }: { id: string; data: {
    subscriptionType: string;
    trainingType?: string;
    price: number;
    discount?: {
      type: 'amount' | 'percentage';
      value: number;
      reason?: string;
    } | null;
    startDate?: string;
    notes?: string;
  } }, { rejectWithValue }) => {
    try {
      // Backend expects subscriptionType in Arabic, so send as is
      const response = await api.renewSubscription(id, {
        ...data,
        subscriptionType: data.subscriptionType, // Send Arabic to backend
      });
      if (response.success && response.data) {
        // Convert MongoDB _id to id
        const subscriber = {
          ...response.data.subscriber,
          id: response.data.subscriber._id || response.data.subscriber.id,
          subscriptionType: response.data.subscriber.subscriptionType, // Backend returns Arabic
          daysRemaining: response.data.subscriber.daysRemaining || 0,
        };
        return {
          subscriber,
          previousSubscription: response.data.previousSubscription,
        };
      }
      return rejectWithValue(response.error?.message || 'Failed to renew subscription');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to renew subscription');
    }
  }
);

export const fetchSubscriberHistory = createAsyncThunk(
  'subscribers/fetchSubscriberHistory',
  async ({ id, page = 1, limit = 20 }: { id: string; page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await api.getSubscriberHistory(id, { page, limit });
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch subscription history');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch subscription history');
    }
  }
);

export const fetchAllSubscriptionHistory = createAsyncThunk(
  'subscribers/fetchAllSubscriptionHistory',
  async (params: {
    page?: number;
    limit?: number;
    subscriberId?: string;
    subscriptionType?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}, { rejectWithValue }) => {
    try {
      const response = await api.getAllSubscriptionHistory(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch subscription history');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch subscription history');
    }
  }
);

const subscribersSlice = createSlice({
  name: 'subscribers',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setSubscriptionPrices: (state, action: PayloadAction<Record<string, { normal: number; vip: number; isActive: boolean }>>) => {
      state.subscriptionPrices = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Subscribers
      .addCase(fetchSubscribers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubscribers.fulfilled, (state, action) => {
        state.loading = false;
        const payload = action.payload;
        
        // Handle different response structures
        if (payload && typeof payload === 'object') {
          // If payload has subscribers directly
          if ('subscribers' in payload) {
            // Convert MongoDB _id to id and subscriptionType from English to Arabic for each subscriber
            const subscribers = Array.isArray(payload.subscribers) 
              ? payload.subscribers.map((sub: any) => ({
                  ...sub,
                  id: sub._id || sub.id, // Convert _id to id
                  subscriptionType: englishToArabic(sub.subscriptionType || sub.subscriptionType), // Convert English to Arabic
                  daysRemaining: sub.daysRemaining || 0,
                }))
              : [];
            
            state.subscribers = subscribers;
            state.stats = payload.stats || state.stats;
            state.pagination = payload.pagination || state.pagination;
          } 
          // If payload is an array (shouldn't happen but handle it)
          else if (Array.isArray(payload)) {
            state.subscribers = payload.map((sub: any) => ({
              ...sub,
              id: sub._id || sub.id,
              subscriptionType: englishToArabic(sub.subscriptionType || sub.subscriptionType), // Convert English to Arabic
              daysRemaining: sub.daysRemaining || 0,
            }));
          }
        } else {
          state.subscribers = [];
        }
      })
      .addCase(fetchSubscribers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create Subscriber
      .addCase(createSubscriber.fulfilled, (state, action) => {
        // subscriptionType is already converted to Arabic in the thunk
        const subscriber = {
          ...action.payload,
          id: action.payload._id || action.payload.id,
          daysRemaining: action.payload.daysRemaining || 0,
        };
        state.subscribers.unshift(subscriber);
        state.stats.total = (state.stats.total || 0) + 1;
        if (subscriber.status === 'نشط') {
          state.stats.active = (state.stats.active || 0) + 1;
        }
      })
      // Update Subscriber
      .addCase(updateSubscriber.fulfilled, (state, action) => {
        // subscriptionType is already converted to Arabic in the thunk
        const subscriber = {
          ...action.payload,
          id: action.payload._id || action.payload.id,
          daysRemaining: action.payload.daysRemaining || 0,
        };
        const index = state.subscribers.findIndex(s => s.id === subscriber.id);
        if (index !== -1) {
          state.subscribers[index] = subscriber;
        }
      })
      // Update Status
      .addCase(updateSubscriberStatus.fulfilled, (state, action) => {
        // Convert MongoDB _id to id and subscriptionType from English to Arabic
        const subscriber = {
          ...action.payload,
          id: action.payload._id || action.payload.id,
          subscriptionType: englishToArabic(action.payload.subscriptionType || action.payload.subscriptionType), // Convert English to Arabic
          daysRemaining: action.payload.daysRemaining || 0,
        };
        const index = state.subscribers.findIndex(s => s.id === subscriber.id);
        if (index !== -1) {
          state.subscribers[index] = subscriber;
        }
      })
      // Delete Subscriber
      .addCase(deleteSubscriber.fulfilled, (state, action) => {
        // action.payload is the deleted id (string)
        const deletedId = action.payload;
        state.subscribers = state.subscribers.filter(s => {
          // Compare both id and _id in case the subscriber still has _id
          return s.id !== deletedId && (s as any)._id !== deletedId;
        });
        state.stats.total = Math.max(0, (state.stats.total || 0) - 1);
      })
      // Fetch Subscription Prices
      .addCase(fetchSubscriptionPrices.fulfilled, (state, action) => {
        state.subscriptionPrices = action.payload;
      })
      // Update Subscription Prices
      .addCase(updateSubscriptionPrices.fulfilled, (state, action) => {
        state.subscriptionPrices = action.payload;
      })
      // Renew Subscription
      .addCase(renewSubscription.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(renewSubscription.fulfilled, (state, action) => {
        state.loading = false;
        const subscriber = action.payload.subscriber;
        const index = state.subscribers.findIndex(s => s.id === subscriber.id);
        if (index !== -1) {
          state.subscribers[index] = subscriber;
        }
      })
      .addCase(renewSubscription.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError: clearSubscribersError, setSubscriptionPrices } = subscribersSlice.actions;
export default subscribersSlice.reducer;

