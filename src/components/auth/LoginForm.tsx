"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { getProviders, signIn } from "next-auth/react";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Label } from "@/components/ui/Label";

/**
 * Open-redirect defense. Only accept same-origin relative paths so that a
 * phishing link `/login?callbackUrl=https://evil.example/...` cannot
 * navigate the post-login browser to an attacker site. Rejects absolute
 * URLs, protocol-relative `//evil.com`, `javascript:` / `data:` URIs,
 * backslash-spoofed URLs, control chars, and oversize inputs.
 *
 * Behavior is exercised in src/lib/open-redirect.test.ts — keep them in
 * sync. Exported so other forms (e.g. a future "switch account" flow)
 * can reuse the validator.
 */
export function safeCallbackUrl(raw: string | null | undefined): string {
  if (!raw) return "/dashboard";
  if (raw.length > 2048) return "/dashboard";
  if (/[\r\n\0]/.test(raw)) return "/dashboard";
  if (!raw.startsWith("/")) return "/dashboard";
  if (raw.startsWith("//") || raw.startsWith("/\\")) return "/dashboard";
  return raw;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  // Validate BEFORE using for navigation or for the OAuth flow's
  // callbackUrl. The untrusted URL comes straight from the query string
  // and is the open-redirect attack surface if left unvalidated.
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"));
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  // Detect whether the Google provider is registered. If GOOGLE_CLIENT_ID
  // and GOOGLE_CLIENT_SECRET are not set, getProviders() omits it.
  useEffect(() => {
    let mounted = true;
    getProviders().then((p) => {
      if (mounted) setGoogleEnabled(Object.keys(p ?? {}).includes("google"));
    });
    return () => {
      mounted = false;
    };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const res = await signIn("credentials", {
      email: values.email.toLowerCase(),
      password: values.password,
      redirect: false,
    });
    if (res?.error) {
      setServerError("Invalid email or password");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {googleEnabled ? (
        <>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => signIn("google", { callbackUrl })}
          >
            <span aria-hidden className="mr-1">🔐</span>
            Continue with Google
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden>
              <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-zinc-500 dark:bg-zinc-900">
                or
              </span>
            </div>
          </div>
        </>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {serverError}
          </p>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...register("email")} />
          {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" autoComplete="current-password" {...register("password")} />
          {errors.password ? <p className="text-sm text-red-600">{errors.password.message}</p> : null}
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Log in
        </Button>

        <p className="text-center text-sm text-zinc-500">
          New here?{" "}
          <Link href="/register" className="font-medium text-emerald-600 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}

