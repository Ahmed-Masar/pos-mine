import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '@/lib/api';
import type {
  EmployeeApiRecord,
  EmployeeDetailResponse,
  EmployeeListResponse,
  UpdateEmployeeStatusPayload,
} from '@/types/employees';

export interface Employee {
  id: string;
  name: string;
  phone: string;
  email: string;
  position: string;
  hireDate: string;
  salary: number;
  status: string;
  shiftType: string;
  nationalId?: string;
  birthDate?: string;
  address?: string;
  supervisor?: string;
  remainingLeaves: number;
  notes?: string;
  isFreeTraining: boolean;
  absenceDays: number;
  leaveDays: number;
  department?: string;
  employmentType?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface EmployeesState {
  employees: Employee[];
  stats: {
    total: number;
    trainers: number;
    reception: number;
    admins: number;
    freeTraining: number;
    totalSavings: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  loading: boolean;
  error: string | null;
}

const STATUS_EN_TO_AR: Record<string, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
  on_leave: 'مجاز',
  terminated: 'موقوف',
};

const STATUS_AR_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_EN_TO_AR).map(([en, ar]) => [ar, en])
);

const toArabicStatus = (status?: string): string => {
  if (!status) return 'غير نشط';
  if (STATUS_EN_TO_AR[status]) return STATUS_EN_TO_AR[status];
  if (STATUS_AR_TO_EN[status]) return status;
  return status;
};

const normalizeDate = (value?: string | null): string => {
  if (!value) return '';
  return value.slice(0, 10);
};

const numeric = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const mapEmployeeFromApi = (employee: EmployeeApiRecord): Employee => ({
  id: employee.id,
  name: employee.name ?? employee.fullName ?? '',
  phone: employee.phone ?? '',
  email: employee.email ?? '',
  position: employee.position ?? '',
  hireDate: normalizeDate(employee.hireDate),
  salary: numeric(employee.salary),
  status: toArabicStatus(employee.status as string | undefined),
  shiftType: employee.shiftType ?? '',
  nationalId: employee.nationalId ?? '',
  birthDate: normalizeDate(employee.birthDate),
  address: employee.address ?? '',
  supervisor: employee.supervisor ?? '',
  remainingLeaves: numeric(employee.remainingLeaves),
  notes: employee.notes ?? '',
  isFreeTraining: Boolean(employee.isFreeTraining),
  absenceDays: numeric(employee.absenceDays),
  leaveDays: numeric(employee.leaveDays),
  department: employee.department ?? '',
  employmentType: employee.employmentType,
  createdAt: employee.createdAt,
  updatedAt: employee.updatedAt,
});

const initialState: EmployeesState = {
  employees: [],
  stats: {
    total: 0,
    trainers: 0,
    reception: 0,
    admins: 0,
    freeTraining: 0,
    totalSavings: 0,
  },
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  loading: false,
  error: null,
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  return fallback;
};

export interface FetchEmployeesParams {
  page?: number;
  perPage?: number;
  search?: string;
  department?: string;
  position?: string;
  status?: string;
  employmentType?: string;
  hireDateFrom?: string;
  hireDateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const fetchEmployees = createAsyncThunk<
  EmployeeListResponse,
  FetchEmployeesParams | undefined,
  { rejectValue: string }
>('employees/fetchEmployees', async (params, { rejectWithValue }) => {
  const response = await api.getEmployees(params);
  if (response.success && response.data) {
    return response.data;
  }
  return rejectWithValue(response.error?.message || 'فشل في تحميل قائمة الموظفين');
});

export const createEmployee = createAsyncThunk<
  EmployeeDetailResponse,
  Partial<EmployeeApiRecord>,
  { rejectValue: string }
>('employees/createEmployee', async (payload, { rejectWithValue }) => {
  const response = await api.createEmployee(payload);
  if (response.success && response.data) {
    return response.data as EmployeeDetailResponse;
  }
  return rejectWithValue(response.error?.message || 'فشل في إنشاء الموظف');
});

export const updateEmployee = createAsyncThunk<
  EmployeeDetailResponse,
  { id: string; data: Partial<EmployeeApiRecord> },
  { rejectValue: string }
>('employees/updateEmployee', async ({ id, data }, { rejectWithValue }) => {
  const response = await api.updateEmployee(id, data);
  if (response.success && response.data) {
    return response.data as EmployeeDetailResponse;
  }
  return rejectWithValue(response.error?.message || 'فشل في تحديث بيانات الموظف');
});

export const deleteEmployee = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>('employees/deleteEmployee', async (id, { rejectWithValue }) => {
  const response = await api.deleteEmployee(id);
  if (response.success) {
    return id;
  }
  return rejectWithValue(response.error?.message || 'فشل في حذف الموظف');
});

export const updateEmployeeStatus = createAsyncThunk<
  { employee: EmployeeApiRecord },
  { id: string; payload: UpdateEmployeeStatusPayload },
  { rejectValue: string }
>('employees/updateEmployeeStatus', async ({ id, payload }, { rejectWithValue }) => {
  const response = await api.updateEmployeeStatus(id, payload);
  if (response.success && response.data) {
    return response.data;
  }
  return rejectWithValue(response.error?.message || 'فشل في تحديث حالة الموظف');
});

export const sendEmployeeNotification = createAsyncThunk<
  { id: string; message: string },
  { id: string; message: string; method: 'whatsapp' | 'sms' | 'email' },
  { rejectValue: string }
>('employees/sendEmployeeNotification', async ({ id, message, method }, { rejectWithValue }) => {
  const response = await api.sendEmployeeNotification(id, message, method);
  if (response.success) {
    return { id, message: 'Notification sent successfully' };
  }
  return rejectWithValue(response.error?.message || 'فشل في إرسال التبليغ');
});

const employeesSlice = createSlice({
  name: 'employees',
  initialState,
  reducers: {
    clearEmployeesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        const { employees = [], stats, pagination } = action.payload ?? {};
        state.employees = employees.map(mapEmployeeFromApi);
        state.stats = {
          total: stats?.total ?? employees.length,
          trainers: stats?.trainers ?? 0,
          reception: stats?.reception ?? 0,
          admins: stats?.admins ?? 0,
          freeTraining: stats?.freeTraining ?? 0,
          totalSavings: stats?.totalSavings ?? 0,
        };
        state.pagination = {
          page: pagination?.page ?? 1,
          limit: pagination?.limit ?? 20,
          total: pagination?.total ?? employees.length,
          totalPages: pagination?.totalPages ?? 1,
        };
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = extractErrorMessage(action.payload, 'فشل في تحميل قائمة الموظفين');
      })
      .addCase(createEmployee.fulfilled, (state, action) => {
        const employee = action.payload?.employee;
        if (employee) {
          state.employees.unshift(mapEmployeeFromApi(employee));
          state.stats.total += 1;
        }
      })
      .addCase(updateEmployee.fulfilled, (state, action) => {
        const employee = action.payload?.employee;
        if (!employee) return;
        const updated = mapEmployeeFromApi(employee);
        const index = state.employees.findIndex((item) => item.id === updated.id);
        if (index !== -1) {
          state.employees[index] = updated;
        }
      })
      .addCase(deleteEmployee.fulfilled, (state, action) => {
        state.employees = state.employees.filter((employee) => employee.id !== action.payload);
        state.stats.total = Math.max(0, state.stats.total - 1);
      })
      .addCase(updateEmployeeStatus.fulfilled, (state, action) => {
        const employee = action.payload?.employee;
        if (!employee) return;
        const updated = mapEmployeeFromApi(employee);
        const index = state.employees.findIndex((item) => item.id === updated.id);
        if (index !== -1) {
          state.employees[index] = updated;
        }
      })
      .addCase(createEmployee.rejected, (state, action) => {
        state.error = extractErrorMessage(action.payload, 'فشل في إنشاء الموظف');
      })
      .addCase(updateEmployee.rejected, (state, action) => {
        state.error = extractErrorMessage(action.payload, 'فشل في تحديث بيانات الموظف');
      })
      .addCase(deleteEmployee.rejected, (state, action) => {
        state.error = extractErrorMessage(action.payload, 'فشل في حذف الموظف');
      })
      .addCase(updateEmployeeStatus.rejected, (state, action) => {
        state.error = extractErrorMessage(action.payload, 'فشل في تحديث حالة الموظف');
      });
  },
});

export const { clearEmployeesError } = employeesSlice.actions;
export default employeesSlice.reducer;
export { STATUS_EN_TO_AR, STATUS_AR_TO_EN };
export { mapEmployeeFromApi as mapEmployeeApiRecord };

