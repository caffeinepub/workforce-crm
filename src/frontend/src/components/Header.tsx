import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { Bell, LogOut, Menu, Search } from "lucide-react";
import type { AppRole } from "../App";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import type { AdminPage, UserPage } from "./Layout";

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  employees: "Employee Management",
  attendance: "Attendance Tracking",
  leaves: "Leave Management",
  payroll: "Payroll & Reports",
  salary: "My Salary",
  profile: "My Profile",
};

interface Props {
  role: AppRole;
  adminPage: AdminPage;
  userPage: UserPage;
  onMenuToggle: () => void;
}

export default function Header({
  role,
  adminPage,
  userPage,
  onMenuToggle,
}: Props) {
  const { actor } = useActor();
  const { clear } = useInternetIdentity();
  const activePage = role === "admin" ? adminPage : userPage;
  const title = pageTitles[activePage] ?? "WorkForce CRM";

  const { data: profile } = useQuery({
    queryKey: ["callerProfile"],
    queryFn: () => actor!.getCallerUserProfile(),
    enabled: !!actor,
  });

  const { data: pendingLeaves } = useQuery({
    queryKey: ["pendingLeaveCount"],
    queryFn: () => actor!.getPendingLeaveCount(),
    enabled: !!actor && role === "admin",
  });

  const name = profile?.name ?? (role === "admin" ? "Admin" : "Employee");
  const initials = name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="flex items-center gap-3 px-4 md:px-6 py-3 bg-card border-b border-border">
      <button
        type="button"
        onClick={onMenuToggle}
        className="lg:hidden p-2 rounded-lg hover:bg-secondary transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1">
        <h1 className="font-bold text-lg text-foreground">{title}</h1>
      </div>

      <div className="hidden md:flex relative w-56">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search..."
          className="pl-9 h-9 bg-secondary border-0 text-sm"
        />
      </div>

      <button
        type="button"
        className="relative p-2 rounded-lg hover:bg-secondary transition-colors"
      >
        <Bell className="h-5 w-5 text-muted-foreground" />
        {pendingLeaves && pendingLeaves > 0n && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive" />
        )}
      </button>

      <div className="flex items-center gap-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="hidden md:block">
          <p className="text-sm font-semibold text-foreground leading-tight">
            {name}
          </p>
          <p className="text-xs text-muted-foreground">
            {role === "admin" ? "Administrator" : "Employee"}
          </p>
        </div>
        <Badge variant="secondary" className="hidden md:flex text-xs">
          {role === "admin" ? "Admin" : "User"}
        </Badge>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={clear}
        className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        title="Log Out"
      >
        <LogOut className="h-4 w-4" />
        <span className="hidden sm:inline text-sm">Log Out</span>
      </Button>
    </header>
  );
}
