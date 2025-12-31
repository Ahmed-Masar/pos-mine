import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '@/lib/api';

interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  email?: string;
  managerId?: string;
  managerName?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

interface BranchesState {
  branches: Branch[];
  transfers: any[];
  credits: any[];
  loading: boolean;
  error: string | null;
}

const initialState: BranchesState = {
  branches: [],
  transfers: [],
  credits: [],
  loading: false,
  error: null,
};

// Async Thunks
export const fetchBranches = createAsyncThunk(
  'branches/fetchBranches',
  async (params?: { search?: string }, { rejectWithValue }) => {
    try {
      const response = await api.getBranches(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch branches');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch branches');
    }
  }
);

export const createBranch = createAsyncThunk(
  'branches/createBranch',
  async (data: Partial<Branch>, { rejectWithValue }) => {
    try {
      const response = await api.createBranch(data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to create branch');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create branch');
    }
  }
);

export const updateBranch = createAsyncThunk(
  'branches/updateBranch',
  async ({ id, data }: { id: string; data: Partial<Branch> }, { rejectWithValue }) => {
    try {
      const response = await api.updateBranch(id, data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to update branch');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update branch');
    }
  }
);

export const deleteBranch = createAsyncThunk(
  'branches/deleteBranch',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.deleteBranch(id);
      if (response.success) {
        return id;
      }
      return rejectWithValue(response.error?.message || 'Failed to delete branch');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete branch');
    }
  }
);

export const fetchBranchTransfers = createAsyncThunk(
  'branches/fetchTransfers',
  async (params?: {
    search?: string;
    fromBranchId?: string;
    toBranchId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }, { rejectWithValue }) => {
    try {
      const response = await api.getBranchTransfers(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch transfers');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch transfers');
    }
  }
);

export const createTransferRequest = createAsyncThunk(
  'branches/createTransfer',
  async (data: any, { rejectWithValue }) => {
    try {
      const response = await api.createTransferRequest(data);
      if (response.success && response.data) {
        return response.data;
      }
      // Return full error object to preserve details
      return rejectWithValue(response.error || { message: 'Failed to create transfer' });
    } catch (error: any) {
      return rejectWithValue(error || { message: 'Failed to create transfer' });
    }
  }
);

export const updateTransferRequest = createAsyncThunk(
  'branches/updateTransferRequest',
  async ({ id, data }: { id: string; data: any }, { rejectWithValue }) => {
    try {
      const response = await api.updateTransferRequest(id, data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to update transfer request');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update transfer request');
    }
  }
);

export const updateTransferStatus = createAsyncThunk(
  'branches/updateTransferStatus',
  async ({ id, status, notes, isPaid }: { id: string; status: string; notes?: string; isPaid?: boolean }, { rejectWithValue }) => {
    try {
      const response = await api.updateTransferStatus(id, status, notes, isPaid);
      if (response.success && response.data) {
        // If backend doesn't return the correct isPaid value, use what we sent
        const result = { ...response.data };
        if (isPaid !== undefined && result.isPaid !== isPaid) {
          result.isPaid = isPaid;
          result.paidAt = isPaid ? new Date().toISOString() : null;
        }
        return result;
      }
      return rejectWithValue(response.error?.message || 'Failed to update transfer status');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update transfer status');
    }
  }
);

export const fetchBranchCredits = createAsyncThunk(
  'branches/fetchCredits',
  async (params?: {
    search?: string;
    branchId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }, { rejectWithValue }) => {
    try {
      const response = await api.getBranchCredits(params);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to fetch credits');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch credits');
    }
  }
);

export const createCredit = createAsyncThunk(
  'branches/createCredit',
  async (data: any, { rejectWithValue }) => {
    try {
      const response = await api.createCredit(data);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to create credit');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create credit');
    }
  }
);

export const markCreditAsPaid = createAsyncThunk(
  'branches/markCreditAsPaid',
  async ({ id, paymentAmount, paymentDate, notes }: { id: string; paymentAmount: number; paymentDate: string; notes?: string }, { rejectWithValue }) => {
    try {
      const response = await api.markCreditAsPaid(id, paymentAmount, paymentDate, notes);
      if (response.success && response.data) {
        return response.data;
      }
      return rejectWithValue(response.error?.message || 'Failed to mark credit as paid');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to mark credit as paid');
    }
  }
);

const branchesSlice = createSlice({
  name: 'branches',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Branches
      .addCase(fetchBranches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBranches.fulfilled, (state, action) => {
        state.loading = false;
        state.branches = action.payload.branches || [];
      })
      .addCase(fetchBranches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create Branch
      .addCase(createBranch.fulfilled, (state, action) => {
        state.branches.push(action.payload);
      })
      // Update Branch
      .addCase(updateBranch.fulfilled, (state, action) => {
        const index = state.branches.findIndex(b => b.id === action.payload.id);
        if (index !== -1) {
          state.branches[index] = action.payload;
        }
      })
      // Delete Branch
      .addCase(deleteBranch.fulfilled, (state, action) => {
        state.branches = state.branches.filter(b => b.id !== action.payload);
      })
      // Fetch Transfers
      .addCase(fetchBranchTransfers.fulfilled, (state, action) => {
        state.transfers = action.payload.transfers || [];
      })
      // Update Transfer Status
      .addCase(updateTransferStatus.fulfilled, (state, action) => {
        const index = state.transfers.findIndex(t => t.id === action.payload.id);
        if (index !== -1) {
          // Merge the payload with existing transfer to preserve all fields
          state.transfers[index] = { 
            ...state.transfers[index], 
            ...action.payload,
            // Ensure isPaid is preserved if it was sent in the request
            isPaid: action.payload.isPaid !== undefined ? action.payload.isPaid : state.transfers[index].isPaid,
          };
        }
      })
      // Create Transfer
      .addCase(createTransferRequest.fulfilled, (state, action) => {
        state.transfers.unshift(action.payload);
      })
      // Update Transfer Request
      .addCase(updateTransferRequest.fulfilled, (state, action) => {
        const index = state.transfers.findIndex(t => t.id === action.payload.id);
        if (index !== -1) {
          state.transfers[index] = { ...state.transfers[index], ...action.payload };
        }
      })
      // Mark Credit as Paid
      .addCase(markCreditAsPaid.fulfilled, (state, action) => {
        const index = state.transfers.findIndex(t => t.id === action.payload.id);
        if (index !== -1) {
          state.transfers[index] = { ...state.transfers[index], ...action.payload };
        }
        // Also update in credits if exists
        const creditIndex = state.credits.findIndex(c => c.id === action.payload.id);
        if (creditIndex !== -1) {
          state.credits[creditIndex] = { ...state.credits[creditIndex], ...action.payload };
        }
      })
      // Fetch Credits
      .addCase(fetchBranchCredits.fulfilled, (state, action) => {
        state.credits = action.payload.credits || [];
      });
  },
});

export const { clearError: clearBranchesError } = branchesSlice.actions;
export default branchesSlice.reducer;

