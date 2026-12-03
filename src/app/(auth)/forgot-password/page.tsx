"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toApiError } from "@/lib/api";
import { forgotPassword, resetPasswordOtp, verifyResetOtp } from "@/lib/otp";
import { OtpInput } from "@/components/auth/OtpInput";
import { Button, Card, CardDescription, CardTitle, Input, Label } from "@/lib/ui-helpers";

type Phase = "email" | "otp" | "reset" | "done";

export default function ForgotPasswordPage() {
  const [phase, setPhase] = useState<Phase>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      // The API always answers the same — it never reveals whether the email exists.
      await forgotPassword(email);
      setCode("");
      setPhase("otp");
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onResend() {
    try {
      await forgotPassword(email); // re-issues a fresh code (enumeration-safe)
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  async function onReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await resetPasswordOtp(email, code, password);
      setPhase("done");
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (phase === "otp") {
    return (
      <Card className="shadow-lg">
        <CardTitle>Enter your code</CardTitle>
        <CardDescription>
          If <span className="font-medium">{email}</span> is registered, we sent it a 6-digit code.
        </CardDescription>
        <div className="mt-6 space-y-4">
          <OtpInput onComplete={setCode} onResend={onResend} error={error} disabled={isSubmitting} />
          <Button
            type="button"
            className="w-full"
            disabled={code.length !== 6 || checking}
            onClick={async () => {
              // Validate the code BEFORE advancing — wrong code shows the error right here.
              setError(null);
              setChecking(true);
              try {
                await verifyResetOtp(email, code);
                setPhase("reset");
              } catch (err) {
                setError(toApiError(err).message);
              } finally {
                setChecking(false);
              }
            }}
          >
            {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Continue
          </Button>
          <button
            type="button"
            className="w-full text-sm text-muted-foreground hover:text-foreground"
            onClick={() => {
              setPhase("email");
              setError(null);
            }}
          >
            Use a different email
          </button>
        </div>
      </Card>
    );
  }

  if (phase === "reset") {
    return (
      <Card className="shadow-lg">
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>Choose a strong password for your account.</CardDescription>
        <form onSubmit={onReset} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input id="password" type="password" autoComplete="new-password" required placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Update password
          </Button>
        </form>
      </Card>
    );
  }

  if (phase === "done") {
    return (
      <Card className="shadow-lg">
        <CardTitle>Password updated</CardTitle>
        <div className="mt-6 flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="h-10 w-10 text-primary" aria-hidden="true" />
          <p className="text-sm text-foreground">Your password has been changed. Please sign in.</p>
          <Link href="/login" className="text-sm font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardTitle>Reset your password</CardTitle>
      <CardDescription>We&apos;ll email you a 6-digit code to confirm it&apos;s you.</CardDescription>

      <form onSubmit={onEmailSubmit} className="mt-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send code
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
