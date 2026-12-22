import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@config/env';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

const TOKEN_KEY = 'token';

export const getToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = async (token: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore
  }
};

export const removeToken = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
};

const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> => {
  const token = await getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      await removeToken();
    }
    throw new Error(data.message || 'Request failed');
  }

  return data;
};

export const api = {
  banners: {
    getAll: (platform?: string) => {
      const query = platform ? `?platform=${platform}` : '';
      return apiRequest<Array<any>>(`/banners${query}`);
    },
  },
  series: {
    getAll: () => apiRequest<Array<any>>('/series'),
    getById: (id: string) => apiRequest<any>(`/series/${id}`),
  },
  auth: {
    register: (name: string, phoneNumber: string, password: string, email: string) =>
      apiRequest<{ user: any; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, phoneNumber, password, email }),
      }),
    sendRegistrationOtp: (email: string) =>
      apiRequest<{ message?: string }>('/auth/register/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    checkRegistrationOtp: (email: string, otp: string) =>
      apiRequest<{ message?: string }>('/auth/register/check-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      }),
    verifyRegistrationOtp: (
      name: string,
      phoneNumber: string,
      password: string,
      email: string,
      otp: string
    ) =>
      apiRequest<{ user: any; token: string }>('/auth/register/verify', {
        method: 'POST',
        body: JSON.stringify({ name, phoneNumber, password, email, otp }),
      }),
    changeUnverifiedEmail: (email: string) =>
      apiRequest<{ user: any }>('/auth/email/change', {
        method: 'PUT',
        body: JSON.stringify({ email }),
      }),
    sendEmailVerificationOtp: () =>
      apiRequest<{ message?: string }>('/auth/email/send-otp', {
        method: 'POST',
      }),
    verifyEmailVerificationOtp: (otp: string) =>
      apiRequest<{ user: any }>('/auth/email/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ otp }),
      }),
    login: (identifier: string, password: string) => {
      const trimmed = identifier.trim();
      const payload = trimmed.includes('@')
        ? { email: trimmed.toLowerCase(), password }
        : { phoneNumber: trimmed, password };
      return apiRequest<{ user: any; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    forgotPassword: (email: string) =>
      apiRequest<{ message?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    verifyResetOtp: (email: string, otp: string) =>
      apiRequest<{ resetToken: string }>('/auth/verify-reset-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      }),
    resetPassword: (email: string, resetToken: string, newPassword: string) =>
      apiRequest<{ message?: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, resetToken, newPassword }),
      }),
    me: () => apiRequest<{ user: any }>('/auth/me'),
    getGoogleAuthUrl: () => apiRequest<{ authUrl: string }>('/auth/google'),
    googleSignIn: (idToken: string) =>
      apiRequest<{ user: any; token: string }>('/auth/android/signin', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      }),
    updateProfile: (data: { name?: string; email?: string; phone?: string }) =>
      apiRequest<{ user: any }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },
  tests: {
    getAll: (params?: { category?: string; search?: string }) => {
      const queryParams = new URLSearchParams();
      if (params?.category) queryParams.append('category', params.category);
      if (params?.search) queryParams.append('search', params.search);
      const query = queryParams.toString();
      return apiRequest<Array<any>>(`/tests${query ? `?${query}` : ''}`);
    },
    getById: (id: string) =>
      apiRequest<{
        test: any;
        questions: any[];
        subjects?: Array<{ name: string; questionCount: number }>;
      }>(`/tests/${id}`),
    getDemoTests: () => apiRequest<Array<any>>('/tests/demo'),
  },
  packages: {
    getAll: (seriesId?: string) => apiRequest<Array<any>>(`/packages${seriesId ? `?series=${seriesId}` : ''}`),
    getById: (id: string) => apiRequest<any>(`/packages/${id}`),
  },
  purchases: {
    createPaymentOrder: (
      packageIds: string[] = [],
      testIdsOrPaymentDetails?:
        | string[]
        | { amount?: number; currency?: string; receipt?: string; couponCode?: string; studyMaterialIds?: string[] },
      optionalPaymentDetails?: {
        amount?: number;
        currency?: string;
        receipt?: string;
        couponCode?: string;
        studyMaterialIds?: string[];
      }
    ) => {
      let testIds: string[] = [];
      let paymentDetails:
        | { amount?: number; currency?: string; receipt?: string; couponCode?: string; studyMaterialIds?: string[] }
        | undefined;

      if (Array.isArray(testIdsOrPaymentDetails)) {
        testIds = testIdsOrPaymentDetails;
        paymentDetails = optionalPaymentDetails;
      } else {
        paymentDetails = testIdsOrPaymentDetails;
      }

      const studyMaterialIds = paymentDetails?.studyMaterialIds || [];

      return apiRequest<{
        order_id: string;
        amount: number;
        currency: string;
        testIds: string[];
        packageIds?: string[];
      }>('/purchases/create-order', {
        method: 'POST',
        body: JSON.stringify({
          ...(packageIds.length > 0 && { packageIds }),
          ...(testIds.length > 0 && { testIds }),
          ...(studyMaterialIds.length > 0 && { studyMaterialIds }),
          ...(paymentDetails?.amount !== undefined && { amount: paymentDetails.amount }),
          ...(paymentDetails?.currency && { currency: paymentDetails.currency }),
          ...(paymentDetails?.receipt && { receipt: paymentDetails.receipt }),
          ...(paymentDetails?.couponCode && { couponCode: paymentDetails.couponCode }),
        }),
      });
    },
    verifyPayment: (paymentDetails: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) =>
      apiRequest<{
        orderId: string;
        paymentId: string;
        status: string;
      }>('/purchases/verify-payment', {
        method: 'POST',
        body: JSON.stringify(paymentDetails),
      }),
    purchaseTests: (packageIds: string[]) =>
      apiRequest<Array<any>>('/purchases', {
        method: 'POST',
        body: JSON.stringify({ packageIds }),
      }),
    getPurchasedTests: () => apiRequest<Array<any>>('/purchases'),
    checkPurchase: (testId: string) =>
      apiRequest<{ isPurchased: boolean }>(`/purchases/check/${testId}`),
  },
  attempts: {
    create: (testId: string) =>
      apiRequest<{ attemptId: string; testId: string; startedAt: string }>('/attempts', {
        method: 'POST',
        body: JSON.stringify({ testId }),
      }),
    getById: (id: string) =>
      apiRequest<{
        attempt: any;
        questions: any[];
        test?: {
          instructions?: string[];
          documents?: Array<{
            title: string;
            url: string;
            originalName?: string;
            fileType?: string;
          }>;
        };
        subjects?: Array<{
          name: string;
          questionIds: string[];
          totalQuestions: number;
          totalMarks: number;
          correctAnswers?: number;
          incorrectAnswers?: number;
          unattemptedAnswers?: number;
          notAttemptedAnswers?: number;
          score?: number;
        }>;
      }>(`/attempts/${id}`),
    update: (
      id: string,
      data: {
        answers?: Record<string, number>;
        markedQuestions?: string[];
        currentQuestionIndex?: number;
        visitedQuestions?: string[];
      }
    ) =>
      apiRequest<{
        attemptId: string;
        answers: Record<string, number>;
        markedQuestions: string[];
        currentQuestionIndex: number;
        visitedQuestions: string[];
      }>(`/attempts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    start: (id: string) =>
      apiRequest<{ startedAt: string }>(`/attempts/${id}/start`, {
        method: 'POST',
      }),
    submit: (id: string) =>
      apiRequest<{
        score: number;
        totalQuestions: number;
        totalMarks: number;
        percentage: number;
        correctAnswers: number;
        incorrectAnswers: number;
        unattemptedAnswers: number;
        notAttemptedAnswers: number;
        rank?: number;
        totalParticipants?: number;
        documents?: Array<{
          title: string;
          url: string;
          originalName?: string;
          fileType?: string;
        }>;
        subjectScores?: Array<{
          name: string;
          totalQuestions: number;
          totalMarks: number;
          correctAnswers: number;
          incorrectAnswers: number;
          unattemptedAnswers: number;
          notAttemptedAnswers: number;
          score: number;
        }>;
      }>(`/attempts/${id}/submit`, {
        method: 'POST',
      }),
    pause: (id: string) =>
      apiRequest<{ paused: boolean; submitted?: boolean }>(`/attempts/${id}/pause`, {
        method: 'POST',
      }),
    resume: (id: string) =>
      apiRequest<{ submitted: boolean; remainingSeconds?: number }>(`/attempts/${id}/resume`, {
        method: 'POST',
      }),
    getUserAttempts: () => apiRequest<Array<any>>('/attempts'),
    getLeaderboard: (limit?: number) =>
      apiRequest<{
        topPerformers: Array<{
          rank: number;
          userId: string;
          userName: string;
          userEmail: string;
          totalAttempts: number;
          averagePercentage: number;
          bestPercentage: number;
          bestScore: number;
        }>;
        userStats: {
          rank: number | null;
          userName: string;
          totalAttempts: number;
          averagePercentage: number;
          bestPercentage: number;
          bestScore: number;
        };
        totalUsers: number;
      }>(`/attempts/leaderboard${limit ? `?limit=${limit}` : ''}`),
  },
  performance: {
    getPerformance: () => apiRequest<any>('/performance'),
  },
  notifications: {
    getAll: (limit = 50) =>
      apiRequest<Array<{
        id: string;
        title: string;
        message: string;
        imageUrl?: string;
        packageId?: string | null;
        testId?: string | null;
        sentAt: string;
      }>>(`/notifications?limit=${limit}`),
    registerDeviceToken: (token: string, platform: 'android' | 'ios' = 'android') =>
      apiRequest<{ message: string }>('/notifications/device-token', {
        method: 'POST',
        body: JSON.stringify({ token, platform }),
      }),
    removeDeviceToken: (token: string) =>
      apiRequest<{ message: string }>('/notifications/device-token', {
        method: 'DELETE',
        body: JSON.stringify({ token }),
      }),
  },
  coupons: {
    getActive: () =>
      apiRequest<Array<{
        id: string;
        code: string;
        title: string;
        description: string;
        discountType: 'percentage' | 'fixed';
        discountValue: number;
        maxDiscountAmount: number | null;
        minOrderAmount: number;
        validFrom: string;
        validUntil: string;
        applicableTo: 'all' | 'packages' | 'tests';
        applicablePackageIds: Array<{ _id?: string; id?: string; name?: string } | string>;
        applicableTestIds: Array<{ _id?: string; id?: string; title?: string } | string>;
        firstOrderOnly?: boolean;
      }>>('/coupons/active'),
    validate: (payload: {
      code: string;
      packageIds?: string[];
      testIds?: string[];
      amount?: number;
    }) =>
      apiRequest<{
        coupon: {
          id: string;
          code: string;
          title: string;
          discountType: 'percentage' | 'fixed';
          discountValue: number;
        };
        discountAmount: number;
        originalSubtotal: number;
        discountedSubtotal: number;
        gstAmount: number;
        finalAmount: number;
      }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
  studyMaterials: {
    getAll: (params?: { type?: 'free' | 'paid'; category?: string; search?: string }) => {
      const qs: string[] = [];
      if (params?.type) qs.push(`type=${encodeURIComponent(params.type)}`);
      if (params?.category) qs.push(`category=${encodeURIComponent(params.category)}`);
      if (params?.search) qs.push(`search=${encodeURIComponent(params.search)}`);
      const query = qs.length > 0 ? `?${qs.join('&')}` : '';
      return apiRequest<Array<any>>(`/study-materials${query}`);
    },
    getById: (id: string) => apiRequest<any>(`/study-materials/${id}`),
    getPurchased: () => apiRequest<Array<any>>('/study-materials/my/purchased'),
  },
};




