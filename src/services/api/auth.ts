import type { UserRole } from '@/types';
import { api } from './client';
import type { ApiUser } from './types';

export interface RequestOtpResult {
  ok: boolean;
  expiresInSec: number;
  smsSent: boolean;
  /** Only present while the server runs with ALLOW_DEV_OTP=true. */
  devCode?: string | null;
}

export interface VerifyOtpResult {
  token: string;
  expiresAt: string;
  user: ApiUser;
}

export const authApi = {
  requestOtp: (phone: string, role: UserRole) =>
    api<RequestOtpResult>('/v1/auth/request-otp', {
      method: 'POST',
      body: { phone, role },
      auth: false,
    }),

  verifyOtp: (phone: string, code: string) =>
    api<VerifyOtpResult>('/v1/auth/verify-otp', {
      method: 'POST',
      body: { phone, code },
      auth: false,
    }),

  me: () => api<ApiUser>('/v1/auth/me'),

  updateMe: (patch: { fullName?: string; email?: string | null; languages?: string[] }) =>
    api<ApiUser>('/v1/auth/me', { method: 'PATCH', body: patch }),
};
