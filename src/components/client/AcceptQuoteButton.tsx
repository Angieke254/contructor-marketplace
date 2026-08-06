"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function AcceptQuoteButton({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);

  async function doAccept() {
    setError(null);
    setIsAccepting(true);
    try {
      const res = await fetch(`/api/quotes/${quoteId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = data.error ?? "Failed to accept quote";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Quote accepted. Job is now in progress.");
      // Re-render the server component so the job status + quote statuses
      // reflect the new state.
      router.refresh();
    } catch {
      const msg = "Network error — please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsAccepting(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">Confirm?</span>
        <Button
          type="button"
          size="sm"
          variant="primary"
          isLoading={isAccepting}
          onClick={doAccept}
        >
          Yes
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isAccepting}
          onClick={() => setConfirming(false)}
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        size="sm"
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        Accept
      </Button>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
