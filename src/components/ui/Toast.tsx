"use client";

import * as React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// Lightweight in-house toast system. Auto-dismiss with manual close.
// No external dep — the codebase already uses tailwind directly, so we
// stay consistent and keep node_modules slim.
//
// Usage:
//   const toast = useToast();
//   toast.success("Review submitted");
//   toast.error("Failed to accept quote");
//
// Mount once at the root: <ToastProvider>{children}</ToastProvider>.

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  /** ms until auto-dismiss; 0 = sticky */
  duration: number;
}

interface ToastApi {
  success: (message: string, opts?: { duration?: number }) => void;
  error: (message: string, opts?: { duration?: number }) => void;
  info: (message: string, opts?: { duration?: number }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Friendly fallback: log to console. Lets component code call useToast
    // outside a provider without crashing during isolated testing.
    return {
      success: (m) => console.info("[toast:success]", m),
      error: (m) => console.warn("[toast:error]", m),
      info: (m) => console.info("[toast:info]", m),
    };
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string, duration: number) => {
      idRef.current += 1;
      const id = idRef.current;
      setItems((prev) => [...prev, { id, kind, message, duration }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m, opts) => push("success", m, opts?.duration ?? 3500),
      error: (m, opts) => push("error", m, opts?.duration ?? 5000),
      info: (m, opts) => push("info", m, opts?.duration ?? 3500),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  // Mount the viewport only after the first client-side render. The
  // provider is a server-rendered component but the toast list lives in
  // state; we guard with a mount flag to avoid hydration mismatch when
  // items are empty.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:right-6 sm:left-auto"
    >
      {items.map((t) => (
        <ToastView key={t.id} item={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastView({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const { kind, message } = item;
  const colors: Record<ToastKind, string> = {
    success:
      "bg-emerald-600 text-white border-emerald-700",
    error:
      "bg-red-600 text-white border-red-700",
    info:
      "bg-white text-zinc-900 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800",
  };
  const icon: Record<ToastKind, string> = {
    success: "✓",
    error: "✕",
    info: "ℹ",
  };
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={
        "pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-md border px-4 py-3 text-sm shadow-lg " +
        colors[kind]
      }
    >
      <span aria-hidden className="text-base font-semibold leading-none">
        {icon[kind]}
      </span>
      <p className="flex-1">{message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
        className="rounded p-1 text-current opacity-80 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        <span aria-hidden>×</span>
      </button>
    </div>
  );
}
