export type EmployeeStatus = 'active' | 'inactive' | 'terminated' | 'on_leave' | 'نشط' | 'غير نشط' | 'مجاز' | 'موقوف';

export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';

export interface ShiftScheduleItem {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface EmployeeApiRecord {
  id: string;
  name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  position?: string;
  status?: EmployeeStatus;
  employmentType?: EmploymentType;
  hireDate?: string;
  terminationDate?: string | null;
  salary?: number;
  notes?: string;
  shiftSchedule?: ShiftScheduleItem[];
  shiftType?: string;
  avatar?: string;
  nationalId?: string;
  birthDate?: string;
  address?: string;
  supervisor?: string;
  remainingLeaves?: number;
  isFreeTraining?: boolean;
  absenceDays?: number;
  leaveDays?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeStats {
  total: number;
  trainers: number;
  reception: number;
  admins: number;
  freeTraining: number;
  totalSavings?: number;
}

export interface EmployeePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EmployeeListResponse {
  employees: EmployeeApiRecord[];
  stats: EmployeeStats;
  pagination: EmployeePagination;
}

export interface SalaryRecord {
  id: string;
  month: string;
  amount: number;
  paymentDate: string;
  notes?: string;
}

export type ActivityLogType =
  | 'create'
  | 'update'
  | 'status_change'
  | 'salary_update'
  | 'note';

export interface ActivityLogEntry {
  id: string;
  type: ActivityLogType;
  summary: string;
  performedBy: string;
  createdAt: string;
}

export interface EmployeeDocument {
  id: string;
  name: string;
  category: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface EmployeeDetailResponse {
  employee: EmployeeApiRecord;
  salaryHistory: SalaryRecord[];
  activityLog: ActivityLogEntry[];
  shiftSchedule?: ShiftScheduleItem[];
  documents?: EmployeeDocument[];
}

export interface AttendanceSummary {
  absenceDays: number;
  leaveDays: number;
  presentDays?: number;
  totalDays?: number;
  records?: Array<{
    date: string;
    status: string;
    notes?: string;
  }>;
}

export interface UpdateEmployeeStatusPayload {
  status: EmployeeStatus;
  reason?: string;
}

export interface UpdateEmployeeSalaryPayload {
  month?: string;
  amount: number;
  paymentDate: string;
  notes?: string;
}


