"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type Props = {
  userId: string;
  userName: string;
  suspended: boolean;
  isSelf: boolean;
};

// Mirrors the inline-confirm pattern used in AcceptQuoteButton.tsx and
// MarkCompleteButton.tsx: button click -> confirm step -> fetch ->
// toast + router.refresh on success.
export function SuspendUserButton({ userId, userName, suspended, isSelf }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);

  if (isSelf) {
    return (
      <span className="text-xs text-zinc-400 dark:text-zinc-500" title="You cannot suspend your own account">
        —
      </span>
    );
  }

  async function doToggle() {
    setError(null);
    setIsPending(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/suspend`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = data.error ?? "Failed";
        setError(msg);
        toast.error(msg);
        return;
      }
      const verb = suspended ? "Unsuspended" : "Suspended";
      toast.success(`${verb} ${userName}.`);
      router.refresh();
    } catch {
      const msg = "Network error";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsPending(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {suspended ? "Reactivate?" : "Suspend?"}
        </span>
        <Button
          type="button"
          size="sm"
          variant={suspended ? "secondary" : "danger"}
          isLoading={isPending}
          onClick={doToggle}
        >
          Yes
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isPending}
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
        variant={suspended ? "secondary" : "danger"}
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        {suspended ? "Unsuspend" : "Suspend"}
      </Button>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
