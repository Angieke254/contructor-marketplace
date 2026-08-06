"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

type PayButtonProps = {
  jobId: string;
  amount: number;
  // Pre-fill with the client's saved phone if we have it.
  defaultPhone?: string | null;
};

/**
 * "Pay with M-Pesa" button + inline form. Renders the button on the job
 * detail page; when the user clicks it, we expand a small form to confirm
 * the phone number and amount, then call /api/payments/stk-push.
 *
 * The customer then sees an M-Pesa PIN prompt on their phone. The actual
 * result lands via the Daraja callback, which updates the Payment row —
 * we don't poll here. The user is told to wait and to refresh.
 */
export function PayButton({ jobId, amount, defaultPhone }: PayButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function reset() {
    setError(null);
    setSuccess(null);
  }

  async function handlePay() {
    reset();
    setIsPaying(true);
    try {
      const res = await fetch("/api/payments/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, phone }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Failed to start payment");
        return;
      }

      setSuccess(
        data.message ??
          "Check your phone — an M-Pesa prompt should appear in a few seconds.",
      );
      // Don't close the form; let the user see the success message and
      // the manual refresh hint.
    } catch {
      setError("Network error — please try again.");
    } finally {
      setIsPaying(false);
    }
  }

  if (!open) {
    return (
      <Button type="button" onClick={() => setOpen(true)}>
        Pay with M-Pesa
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-900/40">
      <div className="space-y-1">
        <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
          Pay KSh {amount.toLocaleString()} via M-Pesa
        </p>
        <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
          You will receive an STK push on your phone to enter your M-Pesa PIN.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">M-Pesa phone number</Label>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          placeholder="0712345678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
      </div>

      {error ? (
        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
      ) : null}
      {success ? (
        <div className="space-y-1">
          <p className="text-sm text-emerald-800 dark:text-emerald-200">
            {success}
          </p>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
            After entering your PIN, refresh this page to see the updated status.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={handlePay}
          isLoading={isPaying}
          disabled={!phone || phone.trim().length < 8}
        >
          Send STK push
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setOpen(false);
            reset();
            // Refresh so any state change from a previous attempt is reflected.
            router.refresh();
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
