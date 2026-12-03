import { request } from "@/lib/api";
import type { RegisterRequest } from "@/types";

/**
 * Email-OTP auth helpers (direct-to-API, no auth cookie involved).
 * Registration: registerAccount → verifyOtp (or resendOtp).
 * Password reset: forgotPassword → resetPasswordOtp (keyed by email).
 */

export interface RegisterResult {
  userId: string;
  message: string;
}

export function registerAccount(payload: RegisterRequest): Promise<RegisterResult> {
  return request<RegisterResult>({ method: "POST", url: "/auth/register", data: payload });
}

export function verifyOtp(userId: string, code: string): Promise<{ verified: boolean }> {
  return request<{ verified: boolean }>({
    method: "POST",
    url: "/auth/verify-otp",
    data: { userId, code },
  });
}

export async function resendOtp(userId: string): Promise<void> {
  await request({ method: "POST", url: "/auth/resend-otp", data: { userId } });
}

export async function forgotPassword(email: string): Promise<void> {
  await request({ method: "POST", url: "/auth/forgot-password", data: { email } });
}

export async function resetPasswordOtp(email: string, code: string, newPassword: string): Promise<void> {
  await request({ method: "POST", url: "/auth/reset-password-otp", data: { email, code, newPassword } });
}

/** Pre-check a reset code at the "Continue" step — 200 only when correct (does not consume it). */
export function verifyResetOtp(email: string, code: string): Promise<{ verified: boolean }> {
  return request<{ verified: boolean }>({
    method: "POST",
    url: "/auth/verify-reset-otp",
    data: { email, code },
  });
}
