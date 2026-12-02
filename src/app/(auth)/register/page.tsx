"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toApiError } from "@/lib/api";
import { registerAccount, resendOtp, verifyOtp } from "@/lib/otp";
import { OtpInput } from "@/components/auth/OtpInput";
import { Button, Card, CardDescription, CardTitle, Input, Label } from "@/lib/ui-helpers";

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
  });
  const [phase, setPhase] = useState<"form" | "otp">("form");
  const [userId, setUserId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      // Registration no longer signs in immediately; it emails a 6-digit code.
      const result = await registerAccount({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || null,
      });
      setUserId(result.userId);
      setCode("");
      setPhase("otp");
    } catch (err) {
      const apiError = toApiError(err);
      setError(
        apiError.code === "CPL_001"
          ? "An account with this email already exists."
          : apiError.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onVerify() {
    if (!userId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await verifyOtp(userId, code);
      // Account is now verified → sign in and go to the dashboard.
      await login(form.email, form.password);
      router.replace("/dashboard");
    } catch (err) {
      setError(toApiError(err).message);
      setIsSubmitting(false);
    }
  }

  async function onResend() {
    if (!userId) return;
    try {
      await resendOtp(userId);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  if (phase === "otp") {
    return (
      <Card className="shadow-lg">
        <CardTitle>Verify your email</CardTitle>
        <CardDescription>
          Enter the 6-digit code we sent to <span className="font-medium">{form.email}</span>.
        </CardDescription>

        <div className="mt-6 space-y-4">
          <OtpInput onComplete={setCode} onResend={onResend} error={error} disabled={isSubmitting} />

          <Button
            type="button"
            className="w-full"
            disabled={isSubmitting || code.length !== 6}
            onClick={onVerify}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Verify &amp; continue
          </Button>

          <button
            type="button"
            className="w-full text-sm text-muted-foreground hover:text-foreground"
            onClick={() => {
              setPhase("form");
              setError(null);
            }}
          >
            Use a different email
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardTitle>Create your account</CardTitle>
      <CardDescription>Customers register here — agents are invited by an admin.</CardDescription>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="firstName">First name</Label>
            <Input id="firstName" required value={form.firstName} onChange={(e) => update("firstName", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Last name</Label>
            <Input id="lastName" required value={form.lastName} onChange={(e) => update("lastName", e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" required placeholder="you@company.com" value={form.email} onChange={(e) => update("email", e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" required placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol" value={form.password} onChange={(e) => update("password", e.target.value)} />
          <p className="text-xs text-muted-foreground">Must contain an uppercase letter, a number and a special character.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
