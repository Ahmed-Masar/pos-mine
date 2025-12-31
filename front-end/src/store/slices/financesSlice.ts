import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '@/lib/api';

interface Transaction {
  id: string;
  type: 'income' | 'expense' | 'salary' | 'subscription';
  category: string;
  amount: number;
  description?: string;
  details?: string;
  date: string;
  branchId?: string;
  branchName?: string;
  employeeId?: string;
  employeeName?: string;
  paymentMethod?: string;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface FinancesState {
  overview: {
    period?: {
      startDate?: string;
      endDate?: string;
      granularity?: string;
    };
    revenue?: {
      total: number;
      subscriptions: number;
      services: number;
      other: number;
      trendPercentage?: number;
    };
    expenses?: {
      total: number;
      salaries: number;
      rent: number;
      utilities: number;
      other: number;
      trendPercentage?: number;
    };
    profit?: {
      total: number;
      percentage: number;
    };
    invoices?: {
      count: number;
      totalAmount: number;
    };
    charts?: {
      monthly?: Array<{ date: string; revenue: number; expenses: number }>;
      halfYearly?: Array<{ month: string; revenue: number; expenses: number }>;
      yearly?: Array<{ month: string; revenue: number; expenses: number }>;
    };
    transactions?: Transaction[];
  };
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  loading: boolean;
  error: string | null;
}

const initialState: FinancesState = {
  overview: {},
  transactions: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  loading: false,
  error: null,
};

// Async Thunks
export const fetchFinanceOverview = createAsyncThunk(
  'finances/fetchOverview',
  async (params?: { startDate?: string; endDate?: string; branchId?: string }, { rejectWithValue }) => {
    try {
      const response = await api.getFinanceOverview(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch overview');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch overview');
    }
  }
);

export const fetchTransactions = createAsyncThunk(
  'finances/fetchTransactions',
  async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    branchId?: string;
  }, { rejectWithValue }) => {
    try {
      const response = await api.getTransactions(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch transactions');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch transactions');
    }
  }
);

export const createTransaction = createAsyncThunk(
  'finances/createTransaction',
  async (data: Partial<Transaction>, { rejectWithValue }) => {
    try {
      const response = await api.createTransaction(data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to create transaction');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create transaction');
    }
  }
);

export const updateTransaction = createAsyncThunk(
  'finances/updateTransaction',
  async ({ id, data }: { id: string; data: Partial<Transaction> }, { rejectWithValue }) => {
    try {
      const response = await api.updateTransaction(id, data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to update transaction');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update transaction');
    }
  }
);

export const deleteTransaction = createAsyncThunk(
  'finances/deleteTransaction',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.deleteTransaction(id);
      if (response.success) {
        return id;
      }
      return rejectWithValue(response.error?.message || 'Failed to delete transaction');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete transaction');
    }
  }
);

const financesSlice = createSlice({
  name: 'finances',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Overview
      .addCase(fetchFinanceOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFinanceOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchFinanceOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch Transactions
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.transactions = action.payload.transactions || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create Transaction
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.transactions.unshift(action.payload);
      })
      // Update Transaction
      .addCase(updateTransaction.fulfilled, (state, action) => {
        const index = state.transactions.findIndex(t => t.id === action.payload.id);
        if (index !== -1) {
          state.transactions[index] = action.payload;
        }
      })
      // Delete Transaction
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.transactions = state.transactions.filter(t => t.id !== action.payload);
      });
  },
});

export const { clearError: clearFinancesError } = financesSlice.actions;
export default financesSlice.reducer;

