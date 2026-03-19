import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Toaster } from "@/components/ui/sonner";
import { CheckCircle, Clock, Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { UserRole } from "./backend.d";
import AppLayout from "./components/Layout";
import { useActor } from "./hooks/useActor";
import { useIdleTimeout } from "./hooks/useIdleTimeout";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import LoginPage from "./pages/Login";

export type AppRole = "admin" | "user" | null;

function PendingApprovalScreen({
  principalId,
  onLogout,
}: { principalId: string; onLogout: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(principalId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-8 pb-8 px-8 text-center space-y-5">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
              <Clock className="h-8 w-8 text-amber-600" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">Waiting for Admin Approval</h2>
            <p className="text-sm text-muted-foreground">
              Your registration has been submitted. The admin will approve your
              account shortly.
            </p>
          </div>
          <div className="bg-muted rounded-lg p-4 space-y-2 text-left">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Your Principal ID
            </p>
            <div className="flex items-center gap-2">
              <p className="text-xs font-mono break-all flex-1">
                {principalId}
              </p>
              <Button
                size="sm"
                variant="ghost"
                className="flex-shrink-0 h-7 w-7 p-0"
                onClick={handleCopy}
              >
                {copied ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            You can share this ID with your admin if they need it to find your
            account.
          </p>
          <Button variant="outline" className="w-full" onClick={onLogout}>
            Log Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function App() {
  const { identity, isInitializing, clear } = useInternetIdentity();
  const { actor } = useActor();
  const [role, setRole] = useState<AppRole>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const approvalRequested = useRef(false);

  const isLoggedIn = !!identity && !identity.getPrincipal().isAnonymous();

  const handleIdleTimeout = useCallback(() => {
    if (isLoggedIn) clear();
  }, [isLoggedIn, clear]);

  useIdleTimeout(handleIdleTimeout, isLoggedIn);

  useEffect(() => {
    if (!actor || !identity) {
      setRole(null);
      setIsPending(false);
      approvalRequested.current = false;
      return;
    }
    const principal = identity.getPrincipal();
    if (principal.isAnonymous()) {
      setRole(null);
      return;
    }
    setRoleLoading(true);
    (async () => {
      try {
        const [roleResult, adminResult] = await Promise.allSettled([
          actor.getCallerUserRole(),
          actor.hasAnyAdmin(),
        ]);
        const r = roleResult.status === "fulfilled" ? roleResult.value : null;
        const adminExists =
          adminResult.status === "fulfilled" ? adminResult.value : false;

        // Auto-promote first login to admin
        if (!adminExists) {
          try {
            await actor.promoteFirstAdmin();
          } catch {
            // may have already succeeded; check below
          }
          setRole("admin");
          return;
        }

        if (r === UserRole.admin) {
          setRole("admin");
          setIsPending(false);
        } else if (r === UserRole.user) {
          setRole("user");
          setIsPending(false);
        } else {
          // Guest: auto-register for approval
          if (!approvalRequested.current) {
            approvalRequested.current = true;
            try {
              await actor.requestApproval();
            } catch {
              // may already be pending
            }
          }
          setIsPending(true);
          setRole(null);
        }
      } finally {
        setRoleLoading(false);
      }
    })();
  }, [actor, identity]);

  if (isInitializing || roleLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">
            Loading WorkForce CRM...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Toaster />
      {!isLoggedIn ? (
        <LoginPage />
      ) : isPending ? (
        <PendingApprovalScreen
          principalId={identity!.getPrincipal().toText()}
          onLogout={clear}
        />
      ) : (
        <AppLayout role={role} />
      )}
    </>
  );
}
