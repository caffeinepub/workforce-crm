import {
  Briefcase,
  Clock,
  DollarSign,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import type { AppRole } from "../App";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import type { AdminPage, UserPage } from "./Layout";

interface Props {
  role: AppRole;
  adminPage: AdminPage;
  userPage: UserPage;
  onAdminNav: (p: AdminPage) => void;
  onUserNav: (p: UserPage) => void;
}

const adminNav = [
  { key: "dashboard" as AdminPage, label: "Dashboard", icon: LayoutDashboard },
  { key: "employees" as AdminPage, label: "Employees", icon: Users },
  { key: "attendance" as AdminPage, label: "Attendance", icon: Clock },
  { key: "leaves" as AdminPage, label: "Leaves", icon: FileText },
  { key: "payroll" as AdminPage, label: "Payroll", icon: DollarSign },
];

const userNav = [
  { key: "dashboard" as UserPage, label: "Dashboard", icon: LayoutDashboard },
  { key: "attendance" as UserPage, label: "Attendance", icon: Clock },
  { key: "leaves" as UserPage, label: "Leave Requests", icon: FileText },
  { key: "salary" as UserPage, label: "Salary", icon: DollarSign },
  { key: "profile" as UserPage, label: "Profile", icon: Settings },
];

export default function Sidebar({
  role,
  adminPage,
  userPage,
  onAdminNav,
  onUserNav,
}: Props) {
  const { clear } = useInternetIdentity();
  const nav = role === "admin" ? adminNav : userNav;
  const activePage = role === "admin" ? adminPage : userPage;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-lg">
          W
        </div>
        <div>
          <p className="font-bold text-sm text-foreground leading-tight">
            WorkForce
          </p>
          <p className="text-xs text-muted-foreground">CRM</p>
        </div>
      </div>

      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-3 py-2">
          <Briefcase className="h-4 w-4 text-sidebar-accent-foreground" />
          <span className="text-xs font-semibold text-sidebar-accent-foreground uppercase tracking-wide">
            {role === "admin" ? "Admin Panel" : "Employee"}
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-0.5">
        {nav.map(({ key, label, icon: Icon }) => {
          const isActive = activePage === key;
          return (
            <button
              type="button"
              key={key}
              onClick={() =>
                role === "admin"
                  ? onAdminNav(key as AdminPage)
                  : onUserNav(key as UserPage)
              }
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
              {isActive && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 pb-4 border-t border-border pt-3">
        <button
          type="button"
          onClick={clear}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Log Out
        </button>
      </div>
    </div>
  );
}
