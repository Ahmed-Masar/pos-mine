import type {
  ActivityLogEntry,
  EmployeeApiRecord,
  EmployeeDetailResponse,
  EmployeeDocument,
  EmployeeListResponse,
  SalaryRecord,
  UpdateEmployeeSalaryPayload,
  UpdateEmployeeStatusPayload,
} from '@/types/employees';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

export interface User {
  id: string; 
  email: string;
  name: string;
  role: string;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Assistant extends User {
  _id?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalPages: number;
  total: number;
}

export interface AssistantsListResponse {
  assistants: Assistant[];
  pagination: PaginationMeta;
}

export interface LoginResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
    refreshToken: string;
    expiresIn: number;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

const getToken = (): string | null => {
  return localStorage.getItem('token');
};

const getRefreshToken = (): string | null => {
  return localStorage.getItem('refreshToken');
};

const setTokens = (token: string, refreshToken: string): void => {
  localStorage.setItem('token', token);
  localStorage.setItem('refreshToken', refreshToken);
};

const clearTokens = (): void => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private normalizeAssistantsResponse(
    data: any,
    fallback: { page: number; limit: number }
  ): AssistantsListResponse {
    const collections = [
      Array.isArray(data) ? data : undefined,
      Array.isArray(data?.assistants) ? data.assistants : undefined,
      Array.isArray(data?.items) ? data.items : undefined,
      Array.isArray(data?.results) ? data.results : undefined,
      Array.isArray(data?.data?.assistants) ? data.data.assistants : undefined,
      Array.isArray(data?.data?.items) ? data.data.items : undefined,
      Array.isArray(data?.data) ? data.data : undefined,
    ];

    const assistants =
      collections.find((collection): collection is Assistant[] => Array.isArray(collection)) || [];

    const paginationSource =
      data?.pagination ??
      data?.meta ??
      data?.metadata ??
      data?.data?.pagination ??
      data?.data?.meta ??
      {};

    const total =
      paginationSource?.total ??
      paginationSource?.totalItems ??
      paginationSource?.totalCount ??
      paginationSource?.itemCount ??
      assistants.length;

    const limit =
      paginationSource?.limit ??
      paginationSource?.perPage ??
      paginationSource?.pageSize ??
      fallback.limit;

    const page =
      paginationSource?.page ??
      paginationSource?.currentPage ??
      paginationSource?.pageNumber ??
      fallback.page;

    const rawTotalPages =
      paginationSource?.totalPages ??
      paginationSource?.pages ??
      paginationSource?.pageCount ??
      (limit > 0 ? Math.ceil(total / limit) : 1);

    const normalizedLimit = limit > 0 ? limit : fallback.limit;
    const normalizedPage = page > 0 ? page : fallback.page;
    const normalizedTotalPages =
      rawTotalPages && rawTotalPages > 0
        ? rawTotalPages
        : total > 0
          ? Math.max(1, Math.ceil(total / normalizedLimit))
          : 1;

    return {
      assistants,
      pagination: {
        page: normalizedPage,
        limit: normalizedLimit,
        totalPages: normalizedTotalPages,
        total,
      },
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = getToken();
    const url = `${this.baseURL}${endpoint}`;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle 401 Unauthorized - token expired
        if (response.status === 401) {
          // Try to refresh token
          const refreshed = await this.refreshToken();
          if (refreshed) {
            // Retry original request with new token
            return this.request<T>(endpoint, options);
          } else {
            // Refresh failed, clear tokens and redirect to login
            clearTokens();
            window.location.href = '/login';
            throw new Error('Session expired. Please login again.');
          }
        }

        // Handle 422 Validation Error - show detailed validation errors
        if (response.status === 422) {
          const errorMessage = data.error?.message || data.message || 'Validation error occurred';
          const errorDetails = data.error?.details || data.details;
          
          // Handle different formats of error details
          let formattedErrors = '';
          
          if (errorDetails) {
            // If details is an array
            if (Array.isArray(errorDetails)) {
              formattedErrors = errorDetails
                .map((error: any) => {
                  if (typeof error === 'string') {
                    return error;
                  } else if (error && typeof error === 'object') {
                    // Handle object format: { field: "message" } or { message: "...", field: "..." }
                    if (error.field && error.message) {
                      return `${error.field}: ${error.message}`;
                    } else if (error.message) {
                      return error.message;
                    } else {
                      // Try to extract field and message from object
                      const entries = Object.entries(error);
                      return entries.map(([key, value]) => {
                        if (typeof value === 'string') {
                          return `${key}: ${value}`;
                        }
                        return `${key}: ${JSON.stringify(value)}`;
                      }).join(', ');
                    }
                  }
                  return String(error);
                })
                .filter((msg: string) => msg.trim().length > 0)
                .join(', ');
            } 
            // If details is an object
            else if (typeof errorDetails === 'object') {
              formattedErrors = Object.entries(errorDetails)
                .map(([field, error]) => {
                  if (typeof error === 'string') {
                    return `${field}: ${error}`;
                  } else if (Array.isArray(error)) {
                    return `${field}: ${error.join(', ')}`;
                  } else if (error && typeof error === 'object') {
                    // Handle nested error objects
                    const nestedError = error as { message?: string };
                    if (typeof nestedError.message === 'string') {
                      return `${field}: ${nestedError.message}`;
                    }
                    return `${field}: ${JSON.stringify(error)}`;
                  }
                  return `${field}: ${String(error)}`;
                })
                .filter((msg: string) => msg.trim().length > 0)
                .join(', ');
            }
            // If details is a string
            else if (typeof errorDetails === 'string') {
              formattedErrors = errorDetails;
            }
          }
          
          // Build final error message
          const finalMessage = formattedErrors 
            ? `${errorMessage}. ${formattedErrors}` 
            : errorMessage;
          
          return {
            success: false,
            error: {
              code: data.error?.code || 'VALIDATION_ERROR',
              message: finalMessage,
              details: errorDetails, // Include raw details for advanced error handling
            },
          };
        }

        return {
          success: false,
          error: data.error || {
            code: 'UNKNOWN_ERROR',
            message: data.message || `Error ${response.status}: ${response.statusText}`,
          },
        };
      }

      // Handle response structure - backend returns { success, data }
      // If response already has success and data, use it directly
      if (data.success !== undefined && data.data !== undefined) {
        return {
          success: data.success,
          data: data.data,
        };
      }
      
      // Otherwise, wrap the response
      return {
        success: true,
        data: data.data || data,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error instanceof Error ? error.message : 'Network error occurred',
        },
      };
    }
  }

  private async refreshToken(): Promise<boolean> {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      return false;
    }

    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setTokens(data.data.token, refreshToken); // Keep same refresh token
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  // Authentication
  async login(email: string, password: string): Promise<ApiResponse<LoginResponse['data']>> {
    const response = await this.request<LoginResponse['data']>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.success && response.data) {
      setTokens(response.data.token, response.data.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response;
  }

  async logout(): Promise<ApiResponse<void>> {
    const response = await this.request<void>('/auth/logout', {
      method: 'POST',
    });

    clearTokens();
    return response;
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return this.request<User>('/auth/me');
  }

  async forgotPassword(email: string): Promise<ApiResponse<void>> {
    return this.request<void>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, password: string): Promise<ApiResponse<void>> {
    return this.request<void>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  // File Upload
  async uploadFile(
    file: File,
    type: 'avatar' | 'document' | 'subscriber_photo' | 'employee_photo' | 'inventory_image',
    folder: 'avatars' | 'subscribers' | 'employees' | 'inventory' | 'documents'
  ): Promise<ApiResponse<{ url: string; key: string; size: number; mimeType: string; uploadedAt: string }>> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    formData.append('folder', folder);

    const url = `${this.baseURL}/upload`;
    const headers: HeadersInit = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || {
            code: 'UPLOAD_ERROR',
            message: data.message || 'Upload failed',
          },
        };
      }

      return {
        success: true,
        data: data.data || data,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error instanceof Error ? error.message : 'Upload failed',
        },
      };
    }
  }

  async deleteFile(fileKey: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/upload/${encodeURIComponent(fileKey)}`, {
      method: 'DELETE',
    });
  }

  // Get image URL - convert to backend endpoint if needed
  // Backend returns relative URLs like: /api/upload/subscribers/123.jpg
  // We need to convert them to full URLs with baseURL
  getImageUrl(imageUrl: string | undefined | null): string | undefined {
    if (!imageUrl) return undefined;
    
    // If it's already a full URL (http/https), check if it needs fixing
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      // If it's a backend URL, return as is
      if (imageUrl.includes(this.baseURL)) {
        return imageUrl;
      }
      
      // If it's an R2 URL, extract key and convert to backend endpoint
      if (imageUrl.includes('r2.cloudflarestorage.com') || imageUrl.includes('cloudflare')) {
        try {
          const urlObj = new URL(imageUrl);
          const pathParts = urlObj.pathname.split('/').filter(Boolean);
          
          // Find folder (subscribers, employees, etc.)
          const folderIndex = pathParts.findIndex(part => 
            ['subscribers', 'employees', 'inventory', 'avatars', 'documents'].includes(part)
          );
          
          if (folderIndex !== -1 && folderIndex < pathParts.length - 1) {
            const folder = pathParts[folderIndex];
            const filename = pathParts.slice(folderIndex + 1).join('/');
            const key = `${folder}/${filename}`;
            // baseURL already contains /api, so use /upload/ directly
            return `${this.baseURL}/upload/${key}`;
          }
        } catch (error) {
          console.error('Error parsing R2 URL:', error);
        }
      }
      
      return imageUrl;
    }
    
    // If it's a relative URL starting with /api/upload/
    if (imageUrl.startsWith('/api/upload/')) {
      // baseURL already contains /api, so we need to remove /api from the path
      // imageUrl: /api/upload/subscribers/123.jpg
      // baseURL: http://localhost:3000/api
      // We want: http://localhost:3000/api/upload/subscribers/123.jpg
      const pathWithoutApi = imageUrl.replace(/^\/api/, '');
      const fullUrl = `${this.baseURL}${pathWithoutApi}`;
      console.log('Image URL conversion:', { imageUrl, baseURL: this.baseURL, pathWithoutApi, fullUrl });
      return fullUrl;
    }
    
    // If it's a relative URL starting with /upload/ (without /api)
    if (imageUrl.startsWith('/upload/')) {
      return `${this.baseURL}${imageUrl}`;
    }
    
    // If it's a relative URL starting with /, assume it's from backend
    if (imageUrl.startsWith('/')) {
      return `${this.baseURL}${imageUrl}`;
    }
    
    // For other cases, return as is
    return imageUrl;
  }

  // Subscribers
  async getSubscribers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    subscriptionType?: string;
    trainingType?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/subscribers${query ? `?${query}` : ''}`);
  }

  async getSubscriber(id: string): Promise<ApiResponse<any>> {
    return this.request(`/subscribers/${id}`);
  }

  async createSubscriber(data: any): Promise<ApiResponse<any>> {
    return this.request('/subscribers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSubscriber(id: string, data: any): Promise<ApiResponse<any>> {
    return this.request(`/subscribers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSubscriber(id: string): Promise<ApiResponse<void>> {
    return this.request(`/subscribers/${id}`, {
      method: 'DELETE',
    });
  }

  async updateSubscriberStatus(id: string, status: string): Promise<ApiResponse<any>> {
    return this.request(`/subscribers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async updateSubscriberDiscount(id: string, discount: { type: 'amount' | 'percentage'; value: number; reason?: string } | null): Promise<ApiResponse<any>> {
    return this.request(`/subscribers/${id}/discount`, {
      method: 'PATCH',
      body: JSON.stringify({ discount }),
    });
  }

  async sendSubscriberNotification(id: string, message: string, method: 'whatsapp' | 'sms' | 'email'): Promise<ApiResponse<void>> {
    return this.request(`/subscribers/${id}/notify`, {
      method: 'POST',
      body: JSON.stringify({ message, method }),
    });
  }

  async getSubscriptionPrices(): Promise<ApiResponse<Record<string, { normal: number; vip: number; isActive: boolean }> | Record<string, number>>> {
    return this.request('/subscribers/prices');
  }

  async updateSubscriptionPrices(prices: Record<string, { normal: number; vip: number; isActive: boolean }>): Promise<ApiResponse<Record<string, { normal: number; vip: number; isActive: boolean }> | Record<string, number>>> {
    return this.request('/subscribers/prices', {
      method: 'PUT',
      body: JSON.stringify(prices),
    });
  }

  // Subscription Renewal
  async renewSubscription(
    id: string,
    data: {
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
    }
  ): Promise<ApiResponse<{ subscriber: any; previousSubscription: any }>> {
    return this.request(`/subscribers/${id}/renew`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Subscription History
  async getSubscriberHistory(
    id: string,
    params?: { page?: number; limit?: number }
  ): Promise<ApiResponse<{ history: any[]; pagination: PaginationMeta }>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/subscribers/${id}/history${query ? `?${query}` : ''}`);
  }

  async getAllSubscriptionHistory(params?: {
    page?: number;
    limit?: number;
    subscriberId?: string;
    subscriptionType?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse<{ history: any[]; pagination: PaginationMeta }>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/subscribers/history/all${query ? `?${query}` : ''}`);
  }

  // Employees
  async getEmployees(params?: {
    page?: number;
    perPage?: number;
    search?: string;
    department?: string;
    status?: string;
    employmentType?: string;
    hireDateFrom?: string;
    hireDateTo?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<ApiResponse<EmployeeListResponse>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request<EmployeeListResponse>(`/employees${query ? `?${query}` : ''}`);
  }

  async getEmployee(id: string): Promise<ApiResponse<EmployeeDetailResponse>> {
    return this.request<EmployeeDetailResponse>(`/employees/${id}`);
  }

  async createEmployee(data: Partial<EmployeeApiRecord>): Promise<ApiResponse<EmployeeDetailResponse>> {
    return this.request<EmployeeDetailResponse>('/employees', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEmployee(
    id: string,
    data: Partial<EmployeeApiRecord>
  ): Promise<ApiResponse<EmployeeDetailResponse>> {
    return this.request<EmployeeDetailResponse>(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async patchEmployee(
    id: string,
    data: Partial<EmployeeApiRecord>
  ): Promise<ApiResponse<EmployeeDetailResponse>> {
    return this.request<EmployeeDetailResponse>(`/employees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteEmployee(id: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<{ message: string }>(`/employees/${id}`, {
      method: 'DELETE',
    });
  }

  async updateEmployeeStatus(
    id: string,
    payload: UpdateEmployeeStatusPayload
  ): Promise<ApiResponse<{ employee: EmployeeApiRecord; activity: ActivityLogEntry }>> {
    return this.request<{ employee: EmployeeApiRecord; activity: ActivityLogEntry }>(
      `/employees/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  }

  async updateEmployeeSalary(
    id: string,
    payload: UpdateEmployeeSalaryPayload
  ): Promise<
    ApiResponse<{
      employee: EmployeeApiRecord;
      salaryHistory: SalaryRecord[];
      activity: ActivityLogEntry;
      lastSalaryRecord?: SalaryRecord;
    }>
  > {
    return this.request<{
      employee: EmployeeApiRecord;
      salaryHistory: SalaryRecord[];
      activity: ActivityLogEntry;
      lastSalaryRecord?: SalaryRecord;
    }>(`/employees/${id}/salary`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async getEmployeeSalaryHistory(
    id: string
  ): Promise<ApiResponse<{ salaryHistory: SalaryRecord[] }>> {
    return this.request<{ salaryHistory: SalaryRecord[] }>(`/employees/${id}/salary-history`);
  }

  async addSalaryPayment(
    id: string,
    data: UpdateEmployeeSalaryPayload
  ): Promise<ApiResponse<{ record: SalaryRecord; salaryHistory: SalaryRecord[] }>> {
    return this.request<{ record: SalaryRecord; salaryHistory: SalaryRecord[] }>(
      `/employees/${id}/salary-history`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }

  async getEmployeeAttendance(id: string, params?: { startDate?: string; endDate?: string }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });
    }
    const query = queryParams.toString();
    return this.request(`/employees/${id}/attendance${query ? `?${query}` : ''}`);
  }

  async getEmployeeDocuments(id: string): Promise<ApiResponse<{ data: EmployeeDocument[] }>> {
    return this.request<{ data: EmployeeDocument[] }>(`/employees/${id}/documents`);
  }

  async sendEmployeeNotification(
    id: string,
    message: string,
    method: 'whatsapp' | 'sms' | 'email'
  ): Promise<ApiResponse<void>> {
    return this.request(`/employees/${id}/notify`, {
      method: 'POST',
      body: JSON.stringify({ message, method }),
    });
  }

  // Finances
  async getFinanceOverview(params?: { startDate?: string; endDate?: string; branchId?: string }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value) queryParams.append(key, String(value));
      });
    }
    const query = queryParams.toString();
    return this.request(`/finances/overview${query ? `?${query}` : ''}`);
  }

  async getTransactions(params?: {
    page?: number;
    limit?: number;
    type?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    branchId?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/finances/transactions${query ? `?${query}` : ''}`);
  }

  async createTransaction(data: any): Promise<ApiResponse<any>> {
    return this.request('/finances/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTransaction(id: string, data: any): Promise<ApiResponse<any>> {
    return this.request(`/finances/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTransaction(id: string): Promise<ApiResponse<void>> {
    return this.request(`/finances/transactions/${id}`, {
      method: 'DELETE',
    });
  }

  // Inventory
  async getInventoryItems(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    branchId?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/inventory${query ? `?${query}` : ''}`);
  }

  async createInventoryItem(data: any): Promise<ApiResponse<any>> {
    return this.request('/inventory', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInventoryItem(id: string, data: any): Promise<ApiResponse<any>> {
    return this.request(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteInventoryItem(id: string): Promise<ApiResponse<void>> {
    return this.request(`/inventory/${id}`, {
      method: 'DELETE',
    });
  }

  // Branches
  async getBranches(params?: {
    search?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/branches${query ? `?${query}` : ''}`);
  }

  async createBranch(data: any): Promise<ApiResponse<any>> {
    return this.request('/branches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBranch(id: string, data: any): Promise<ApiResponse<any>> {
    return this.request(`/branches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBranch(id: string): Promise<ApiResponse<void>> {
    return this.request(`/branches/${id}`, {
      method: 'DELETE',
    });
  }

  async getBranchTransfers(params?: {
    search?: string;
    fromBranchId?: string;
    toBranchId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/branches/transfers${query ? `?${query}` : ''}`);
  }

  async createTransferRequest(data: any): Promise<ApiResponse<any>> {
    return this.request('/branches/transfers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTransferRequest(id: string, data: any): Promise<ApiResponse<any>> {
    return this.request(`/branches/transfers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateTransferStatus(id: string, status: string, notes?: string, isPaid?: boolean): Promise<ApiResponse<any>> {
    const body: any = { status };
    if (notes) body.notes = notes;
    // Always include isPaid if it's provided, even if it's false
    if (isPaid !== undefined && isPaid !== null) {
      body.isPaid = isPaid;
    }
    
    return this.request(`/branches/transfers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  // Direct Sales
  async getDirectSales(params?: {
    branchId?: string;
    itemId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/direct-sales${query ? `?${query}` : ''}`);
  }

  async createDirectSale(data: {
    saleId?: string;
    branchId: string;
    itemId: string;
    quantity: number;
    unitPrice?: number;
    totalPrice?: number;
    notes?: string;
  }): Promise<ApiResponse<any>> {
    return this.request('/direct-sales', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBranchCredits(params?: {
    search?: string;
    branchId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/branches/credits${query ? `?${query}` : ''}`);
  }

  async createCredit(data: any): Promise<ApiResponse<any>> {
    return this.request('/branches/credits', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async markCreditAsPaid(id: string, paymentAmount: number, paymentDate: string, notes?: string): Promise<ApiResponse<any>> {
    return this.request(`/branches/credits/${id}/pay`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentAmount, paymentDate, notes }),
    });
  }

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<ApiResponse<{ message?: string }>> {
    return this.request<{ message?: string }>('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  async getAssistants(params: {
    page?: number;
    limit?: number;
    search?: string;
  } = {}): Promise<ApiResponse<AssistantsListResponse>> {
    const queryParams = new URLSearchParams();

    if (params.page !== undefined) {
      queryParams.append('page', String(params.page));
    }
    if (params.limit !== undefined) {
      queryParams.append('limit', String(params.limit));
    }
    if (params.search) {
      queryParams.append('search', params.search);
    }

    const query = queryParams.toString();

    const response = await this.request<any>(`/users/assistants${query ? `?${query}` : ''}`);

    if (!response.success || !response.data) {
      return response as ApiResponse<AssistantsListResponse>;
    }

    const normalized = this.normalizeAssistantsResponse(response.data, {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    });

    return {
      success: true,
      data: normalized,
    };
  }

  async createAssistant(payload: {
    name: string;
    email: string;
    password: string;
    avatar?: string;
  }): Promise<ApiResponse<{ assistant: Assistant }>> {
    return this.request<{ assistant: Assistant }>('/users/assistants', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateAssistant(
    id: string,
    payload: {
      name?: string;
      email?: string;
      password?: string;
      avatar?: string;
    }
  ): Promise<ApiResponse<{ assistant: Assistant }>> {
    return this.request<{ assistant: Assistant }>(`/users/assistants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async deleteAssistant(id: string): Promise<ApiResponse<{ message?: string }>> {
    return this.request<{ message?: string }>(`/users/assistants/${id}`, {
      method: 'DELETE',
    });
  }

  // Dashboard
  async getDashboardStats(params?: {
    period?: '3months' | '6months' | 'year';
    startDate?: string;
    endDate?: string;
    branchId?: string;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/dashboard/stats${query ? `?${query}` : ''}`);
  }

  async getDashboardInsights(params?: {
    period?: '3months' | '6months' | 'year';
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/dashboard/insights${query ? `?${query}` : ''}`);
  }

  async getDashboardActivities(params?: {
    limit?: number;
    type?: 'all' | 'financial' | 'subscription' | 'employee' | 'settings';
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/dashboard/activities${query ? `?${query}` : ''}`);
  }

  async getDashboardAlerts(params?: {
    status?: 'all' | 'new' | 'urgent';
    limit?: number;
  }): Promise<ApiResponse<any>> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request(`/dashboard/alerts${query ? `?${query}` : ''}`);
  }

  async getDevelopmentOffers(): Promise<ApiResponse<any>> {
    return this.request('/dashboard/development-offers');
  }

  async submitOfferRequest(data: {
    offerId: string;
    offerTitle?: string;
    name: string;
    phone: string;
    notes?: string;
  }): Promise<ApiResponse<any>> {
    return this.request('/dashboard/development-offers/request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async submitCustomIdea(data: {
    name: string;
    phone: string;
    description: string;
  }): Promise<ApiResponse<any>> {
    return this.request('/dashboard/development-offers/custom-idea', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async predictRevenue(subscribers: number): Promise<ApiResponse<any>> {
    return this.request('/dashboard/predict-revenue', {
      method: 'POST',
      body: JSON.stringify({ subscribers }),
    });
  }

  async downloadPDFReport(params?: {
    period?: '3months' | '6months' | 'year';
  }): Promise<ApiResponse<Blob>> {
    const token = getToken();
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    const url = `${this.baseURL}/dashboard/report/pdf${query ? `?${query}` : ''}`;
    const headers: HeadersInit = {};

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.error || {
            code: 'DOWNLOAD_ERROR',
            message: 'Failed to download PDF report',
          },
        };
      }

      const blob = await response.blob();
      return {
        success: true,
        data: blob,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error instanceof Error ? error.message : 'Network error occurred',
        },
      };
    }
  }

  // Global Search - Search across all resources
  async globalSearch(searchQuery: string, limit: number = 10): Promise<ApiResponse<{
    subscribers?: any[];
    employees?: any[];
    inventory?: any[];
    branches?: any[];
  }>> {
    if (!searchQuery || searchQuery.length < 2) {
      return {
        success: true,
        data: {
          subscribers: [],
          employees: [],
          inventory: [],
          branches: [],
        },
      };
    }

    try {
      // Search in parallel across all resources
      const [subscribersRes, employeesRes, inventoryRes, branchesRes] = await Promise.allSettled([
        this.getSubscribers({ search: searchQuery, limit, page: 1 }),
        this.getEmployees({ search: searchQuery, perPage: limit, page: 1 }),
        this.getInventoryItems({ search: searchQuery, limit, page: 1 }),
        this.getBranches({ search: searchQuery }),
      ]);

      const results: {
        subscribers?: any[];
        employees?: any[];
        inventory?: any[];
        branches?: any[];
      } = {};

      if (subscribersRes.status === 'fulfilled' && subscribersRes.value.success) {
        results.subscribers = subscribersRes.value.data?.subscribers || [];
      }

      if (employeesRes.status === 'fulfilled' && employeesRes.value.success) {
        results.employees = employeesRes.value.data?.employees || [];
      }

      if (inventoryRes.status === 'fulfilled' && inventoryRes.value.success) {
        results.inventory = inventoryRes.value.data?.items || [];
      }

      if (branchesRes.status === 'fulfilled' && branchesRes.value.success) {
        results.branches = branchesRes.value.data?.branches || [];
      }

      return {
        success: true,
        data: results,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'SEARCH_ERROR',
          message: error instanceof Error ? error.message : 'Search error occurred',
        },
      };
    }
  }
}

// Export singleton instance
export const api = new ApiClient(API_BASE_URL);

// Export helper functions
export const isAuthenticated = (): boolean => {
  return !!getToken();
};

export const getStoredUser = (): User | null => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
};

