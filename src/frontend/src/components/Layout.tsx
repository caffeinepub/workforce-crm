import { useState } from "react";
import type { AppRole } from "../App";
import AdminAttendance from "../pages/admin/AdminAttendance";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminEmployees from "../pages/admin/AdminEmployees";
import AdminLeaves from "../pages/admin/AdminLeaves";
import AdminPayroll from "../pages/admin/AdminPayroll";
import UserAttendanceHistory from "../pages/user/UserAttendanceHistory";
import UserDashboard from "../pages/user/UserDashboard";
import UserLeaveRequests from "../pages/user/UserLeaveRequests";
import UserProfile from "../pages/user/UserProfile";
import UserSalary from "../pages/user/UserSalary";
import Header from "./Header";
import Sidebar from "./Sidebar";

export type AdminPage =
  | "dashboard"
  | "employees"
  | "attendance"
  | "leaves"
  | "payroll";
export type UserPage =
  | "dashboard"
  | "attendance"
  | "leaves"
  | "salary"
  | "profile";

interface Props {
  role: AppRole;
}

export default function AppLayout({ role }: Props) {
  const [adminPage, setAdminPage] = useState<AdminPage>("dashboard");
  const [userPage, setUserPage] = useState<UserPage>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderAdminContent = () => {
    switch (adminPage) {
      case "dashboard":
        return <AdminDashboard />;
      case "employees":
        return <AdminEmployees />;
      case "attendance":
        return <AdminAttendance />;
      case "leaves":
        return <AdminLeaves />;
      case "payroll":
        return <AdminPayroll />;
    }
  };

  const renderUserContent = () => {
    switch (userPage) {
      case "dashboard":
        return <UserDashboard />;
      case "attendance":
        return <UserAttendanceHistory />;
      case "leaves":
        return <UserLeaveRequests />;
      case "salary":
        return <UserSalary />;
      case "profile":
        return <UserProfile />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {sidebarOpen && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: overlay backdrop
        <div
          role="presentation"
          className="fixed inset-0 z-20 bg-foreground/20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-60 transform bg-card border-r border-border transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar
          role={role}
          adminPage={adminPage}
          userPage={userPage}
          onAdminNav={(p) => {
            setAdminPage(p);
            setSidebarOpen(false);
          }}
          onUserNav={(p) => {
            setUserPage(p);
            setSidebarOpen(false);
          }}
        />
      </aside>

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Header
          role={role}
          adminPage={adminPage}
          userPage={userPage}
          onMenuToggle={() => setSidebarOpen((o) => !o)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {role === "admin" ? renderAdminContent() : renderUserContent()}
        </main>
      </div>
    </div>
  );
}
