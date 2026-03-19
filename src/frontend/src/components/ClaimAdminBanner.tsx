import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../hooks/useActor";

interface Props {
  onClaimed: () => void;
}

export default function ClaimAdminBanner({ onClaimed }: Props) {
  const { actor } = useActor();
  const [loading, setLoading] = useState(false);

  const handleClaim = async () => {
    if (!actor) {
      toast.error("Not connected. Please refresh and try again.");
      return;
    }
    setLoading(true);
    try {
      // Always get fresh admin status
      const adminExists = await actor.hasAnyAdmin();
      if (adminExists) {
        // Check if we're already the admin
        let alreadyAdmin = false;
        try {
          alreadyAdmin = await actor.isCallerAdmin();
        } catch {
          /* ignore */
        }
        if (alreadyAdmin) {
          toast.success("You already have Admin access.");
          onClaimed();
          setTimeout(() => window.location.reload(), 1200);
          return;
        }
        toast.error("An admin already exists. Contact them for access.");
        return;
      }

      // Try to claim
      let success = false;
      try {
        success = await actor.promoteFirstAdmin();
      } catch {
        // promoteFirstAdmin may have succeeded despite throwing — check
        try {
          success = await actor.isCallerAdmin();
        } catch {
          success = false;
        }
      }

      if (success) {
        toast.success("You are now the Admin!");
        onClaimed();
        setTimeout(() => window.location.reload(), 1200);
      } else {
        toast.error(
          "Could not claim Admin access. Please refresh and try again.",
        );
      }
    } catch (err) {
      console.error("Claim admin error:", err);
      toast.error(
        "Something went wrong. Please refresh the page and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-lg p-8 max-w-md w-full mx-4 space-y-5 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mx-auto">
          <svg
            aria-label="Admin lock icon"
            role="img"
            className="h-7 w-7 text-primary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-bold">No Admin Configured</h2>
          <p className="text-sm text-muted-foreground mt-2">
            This is the first time anyone has logged in. You can claim the Admin
            role to set up the system.
          </p>
        </div>
        <button
          type="button"
          data-ocid="claim_admin.primary_button"
          onClick={handleClaim}
          disabled={loading}
          className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? "Claiming..." : "Claim Admin Access"}
        </button>
        <p className="text-xs text-muted-foreground">
          This option is only available when no admin exists yet.
        </p>
      </div>
    </div>
  );
}
