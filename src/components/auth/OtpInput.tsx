"use client";

import { useEffect, useRef, useState } from "react";

interface OtpInputProps {
  onComplete: (code: string) => void;
  onResend: () => void;
  length?: number;
  expirySeconds?: number;
  resendCooldownSeconds?: number;
  disabled?: boolean;
  error?: string | null;
}

/**
 * 6-digit OTP entry with auto-advance, paste support, an expiry countdown and a
 * resend link that re-arms on a cooldown.
 */
export function OtpInput({
  onComplete,
  onResend,
  length = 6,
  expirySeconds = 600,
  resendCooldownSeconds = 60,
  disabled = false,
  error = null,
}: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const [expiry, setExpiry] = useState(expirySeconds);
  const [resendIn, setResendIn] = useState(resendCooldownSeconds);

  useEffect(() => {
    const t = setInterval(() => setExpiry((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setResendIn((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  function commit(next: string[]) {
    setDigits(next);
    const code = next.join("");
    if (code.length === length && next.every((d) => d !== "")) onComplete(code);
  }

  function setAt(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "");
    const next = [...digits];
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, length).split("");
      for (let j = 0; j < length; j++) next[j] = chars[j] ?? "";
      commit(next);
      refs.current[Math.min(chars.length, length - 1)]?.focus();
      return;
    }
    next[index] = cleaned;
    commit(next);
    if (cleaned && index < length - 1) refs.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) refs.current[index - 1]?.focus();
  }

  const mm = String(Math.floor(expiry / 60)).padStart(2, "0");
  const ss = String(expiry % 60).padStart(2, "0");

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-2">
        {Array.from({ length }).map((_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={1}
            disabled={disabled}
            value={digits[i]}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            className="h-12 w-10 rounded-lg border border-input bg-background text-center text-lg font-semibold outline-none focus:border-primary disabled:opacity-50"
            aria-label={`Digit ${i + 1}`}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{expiry > 0 ? `Code expires in ${mm}:${ss}` : "Code expired — request a new one"}</span>
        <button
          type="button"
          onClick={() => {
            onResend();
            setResendIn(resendCooldownSeconds);
          }}
          disabled={disabled || resendIn > 0}
          className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
        </button>
      </div>
    </div>
  );
}
