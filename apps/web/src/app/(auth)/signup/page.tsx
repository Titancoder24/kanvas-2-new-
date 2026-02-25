"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Chrome } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PASSWORD_MIN_LENGTH = 8;

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
    form?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  function validate(): boolean {
    const next: typeof errors = {};

    if (!email.trim()) {
      next.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = "Enter a valid email address.";
    }

    if (!password) {
      next.password = "Password is required.";
    } else if (password.length < PASSWORD_MIN_LENGTH) {
      next.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
    }

    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      next.confirmPassword = "Passwords do not match.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setErrors({
            form: "An account with this email already exists. Try signing in instead.",
          });
        } else {
          setErrors({ form: error.message });
        }
        return;
      }

      setEmailSent(true);
    } catch {
      setErrors({ form: "An unexpected error occurred. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignUp() {
    setGoogleLoading(true);
    setErrors({});

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (error) {
        setErrors({ form: error.message });
        setGoogleLoading(false);
      }
    } catch {
      setErrors({ form: "Failed to initiate Google sign-up." });
      setGoogleLoading(false);
    }
  }

  /* ── Email confirmation state ─────────────────────────── */
  if (emailSent) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
          <Mail size={24} className="text-blue-400" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-text-primary">
          Check your email
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          We sent a confirmation link to{" "}
          <span className="font-medium text-text-primary">{email}</span>.
          Click the link to activate your account and get started.
        </p>
        <p className="mt-4 text-xs text-text-tertiary">
          Didn&apos;t receive it? Check your spam folder or{" "}
          <button
            type="button"
            className="font-medium text-blue-400 transition-colors duration-150 hover:text-blue-500"
            onClick={() => setEmailSent(false)}
          >
            try again
          </button>
          .
        </p>
        <Link
          href="/login"
          className="mt-6 text-sm font-medium text-blue-400 transition-colors duration-150 hover:text-blue-500"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  /* ── Sign-up form ─────────────────────────────────────── */
  return (
    <div className="flex flex-col">
      <h1 className="text-xl font-semibold tracking-tight text-text-primary">
        Create your account
      </h1>
      <p className="mt-1.5 text-sm text-text-secondary">
        Join 10,000+ developers who never lose a UI commit.
      </p>

      {errors.form && (
        <div
          className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
          role="alert"
        >
          {errors.form}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email)
              setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          error={errors.email}
          icon={<Mail size={16} aria-hidden="true" />}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          placeholder="Min. 8 characters"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password)
              setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
          hint={
            !errors.password && password.length > 0 && password.length < PASSWORD_MIN_LENGTH
              ? `${PASSWORD_MIN_LENGTH - password.length} more character${PASSWORD_MIN_LENGTH - password.length === 1 ? "" : "s"} needed`
              : undefined
          }
          icon={<Lock size={16} aria-hidden="true" />}
          autoComplete="new-password"
          required
        />

        <Input
          label="Confirm password"
          type="password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword)
              setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
          }}
          error={errors.confirmPassword}
          icon={<Lock size={16} aria-hidden="true" />}
          autoComplete="new-password"
          required
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          className="mt-1"
        >
          Create account
        </Button>
      </form>

      {/* Divider */}
      <div className="relative my-6 flex items-center">
        <div className="flex-1 border-t border-border-secondary" />
        <span className="px-3 text-xs text-text-tertiary">or</span>
        <div className="flex-1 border-t border-border-secondary" />
      </div>

      {/* Google OAuth */}
      <Button
        type="button"
        variant="secondary"
        size="lg"
        fullWidth
        loading={googleLoading}
        onClick={handleGoogleSignUp}
      >
        <Chrome size={16} aria-hidden="true" />
        Continue with Google
      </Button>

      {/* Terms */}
      <p className="mt-5 text-center text-xs leading-relaxed text-text-tertiary">
        By creating an account, you agree to our{" "}
        <Link
          href="/terms"
          className="text-text-secondary underline decoration-border-secondary underline-offset-2 transition-colors duration-150 hover:text-text-primary"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="text-text-secondary underline decoration-border-secondary underline-offset-2 transition-colors duration-150 hover:text-text-primary"
        >
          Privacy Policy
        </Link>
        .
      </p>

      {/* Sign in link */}
      <p className="mt-5 text-center text-sm text-text-secondary">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-blue-400 transition-colors duration-150 hover:text-blue-500"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
