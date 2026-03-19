import { Button } from "@/components/ui/button";
import { BarChart3, Clock, Loader2, Shield, User, Users } from "lucide-react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function LoginPage() {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();
  const [loginIntent, setLoginIntent] = useState<"admin" | "employee" | null>(
    null,
  );

  const handleLogin = (intent: "admin" | "employee") => {
    setLoginIntent(intent);
    localStorage.setItem("loginIntent", intent);
    login();
  };

  const isLoading = isLoggingIn || isInitializing;

  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-5/12 bg-primary flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-foreground/10 text-primary-foreground font-bold text-xl">
            W
          </div>
          <span className="text-primary-foreground font-bold text-xl">
            WorkForce CRM
          </span>
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-primary-foreground leading-tight">
              Manage your team
              <br />
              with confidence.
            </h2>
            <p className="mt-4 text-primary-foreground/70 text-lg">
              Attendance tracking, leave management, and payroll all in one
              place.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {[
              { icon: Users, text: "Employee and role management" },
              { icon: Clock, text: "Real-time attendance tracking" },
              { icon: BarChart3, text: "Payroll reports and analytics" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-foreground/10">
                  <Icon className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-primary-foreground/80 text-sm">
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-primary-foreground/50 text-sm">
          &copy; {new Date().getFullYear()} WorkForce CRM
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-2xl space-y-8">
          <div className="lg:hidden flex items-center gap-3 justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-xl">
              W
            </div>
            <span className="font-bold text-xl">WorkForce CRM</span>
          </div>

          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Welcome back</h1>
            <p className="text-muted-foreground">
              Choose how you would like to sign in
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div
              data-ocid="admin.card"
              className="group bg-card border border-border rounded-2xl p-7 flex flex-col items-center text-center space-y-5 shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-200"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 group-hover:bg-primary/15 transition-colors">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-foreground">
                  Admin Panel
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Full access to manage employees, attendance, leaves, and
                  payroll
                </p>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1 text-left w-full">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                  Employee management and CRUD
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                  Approve leaves and attendance
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                  Payroll and salary reports
                </li>
              </ul>
              <Button
                data-ocid="admin.primary_button"
                onClick={() => handleLogin("admin")}
                disabled={isLoading}
                className="w-full h-11 text-sm font-semibold mt-auto"
              >
                {isLoading && loginIntent === "admin" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  "Login as Admin"
                )}
              </Button>
            </div>

            <div
              data-ocid="employee.card"
              className="group bg-card border border-border rounded-2xl p-7 flex flex-col items-center text-center space-y-5 shadow-sm hover:shadow-md hover:border-accent/40 transition-all duration-200"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 group-hover:bg-accent/15 transition-colors">
                <User className="h-8 w-8 text-accent" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-foreground">
                  Employee Portal
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Clock in/out, submit leave requests, view your salary and
                  attendance
                </p>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1 text-left w-full">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent flex-shrink-0" />
                  Clock in and out daily
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent flex-shrink-0" />
                  Submit and track leave requests
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent flex-shrink-0" />
                  View salary and attendance history
                </li>
              </ul>
              <Button
                data-ocid="employee.primary_button"
                onClick={() => handleLogin("employee")}
                disabled={isLoading}
                variant="outline"
                className="w-full h-11 text-sm font-semibold mt-auto border-accent/30 hover:bg-accent/5 hover:border-accent/60"
              >
                {isLoading && loginIntent === "employee" ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  "Login as Employee"
                )}
              </Button>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Secured by{" "}
            <span className="font-semibold text-foreground">
              Internet Identity
            </span>
            . No passwords required. Your role is determined automatically after
            sign-in.
          </p>

          <p className="text-center text-xs text-muted-foreground/60">
            &copy; {new Date().getFullYear()}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
              className="underline underline-offset-2 hover:text-muted-foreground"
              target="_blank"
              rel="noopener noreferrer"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
