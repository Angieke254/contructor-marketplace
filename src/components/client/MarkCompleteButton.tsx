"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

// "Mark complete" button for a job whose payment has settled.
// Mirrors the inline-confirm pattern used in AcceptQuoteButton.tsx. The
// API route enforces the actual rules (client-only, owner-only,
// IN_PROGRESS + ACCEPTED quote + SUCCESS payment); this component
// just renders and re-fetches.
export function MarkCompleteButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  async function doComplete() {
    setError(null);
    setIsCompleting(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = data.error ?? "Failed to mark job complete";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Job marked complete. Leave a review when you're ready.");
      // Re-render so the page reflects COMPLETED status and the new
      // "Leave a review" section appears.
      router.refresh();
    } catch {
      const msg = "Network error — please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsCompleting(false);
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
          isLoading={isCompleting}
          onClick={doComplete}
        >
          Yes
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isCompleting}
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
        Mark complete
      </Button>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
