"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type Props = {
  contractorId: string;
  contractorName: string;
  verified: boolean;
};

// Toggles ContractorProfile.verified. Inline-confirm pattern (no
// self-guard because contractors never see this button).
export function VerifyContractorButton({ contractorId, contractorName, verified }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function doToggle() {
    setError(null);
    setIsPending(true);
    try {
      const res = await fetch(`/api/admin/contractors/${contractorId}/verify`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = data.error ?? "Failed";
        setError(msg);
        toast.error(msg);
        return;
      }
      const verb = verified ? "Unverified" : "Verified";
      toast.success(`${verb} ${contractorName}.`);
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
          {verified ? "Unverify?" : "Verify?"}
        </span>
        <Button
          type="button"
          size="sm"
          variant={verified ? "secondary" : "primary"}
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
        variant={verified ? "secondary" : "primary"}
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        {verified ? "Unverify" : "Verify"}
      </Button>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : null}
    </div>
  );
}
