import { getJson, postJson } from './client';

export interface AuthConfigResponse {
  ok?: boolean;
  otpEnabled?: boolean;
  qrEnabled?: boolean;
  googleEnabled?: boolean;
}

export async function fetchAuthConfig() {
  return getJson<AuthConfigResponse>('/api/auth/config', 4000);
}

export async function requestEmailOtp(email: string, website?: string) {
  return postJson<{ ok: boolean; previewCode?: string; error?: string }>('/api/auth/otp/request', {
    email,
    website,
  });
}

export async function verifyEmailOtp(email: string, code: string) {
  return postJson<{ ok: boolean; token?: string; error?: string }>('/api/auth/otp/verify', {
    email,
    code,
  });
}

export async function logoutAuthV3() {
  return postJson<{ ok: boolean }>('/api/auth/v3/logout', {});
}
