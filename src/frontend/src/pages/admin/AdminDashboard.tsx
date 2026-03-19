import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Clock, DollarSign, FileText, Users } from "lucide-react";
import { LeaveStatus } from "../../backend";
import { useActor } from "../../hooks/useActor";

const mockAttendanceData = [
  { month: "Sep", present: 85, absent: 15 },
  { month: "Oct", present: 90, absent: 10 },
  { month: "Nov", present: 78, absent: 22 },
  { month: "Dec", present: 92, absent: 8 },
  { month: "Jan", present: 88, absent: 12 },
  { month: "Feb", present: 94, absent: 6 },
];

export default function AdminDashboard() {
  const { actor } = useActor();

  const { data: totalUsers } = useQuery({
    queryKey: ["totalUsers"],
    queryFn: () => actor!.getTotalUsersCount(),
    enabled: !!actor,
  });

  const { data: attendanceToday } = useQuery({
    queryKey: ["attendanceToday"],
    queryFn: () => actor!.getTotalAttendanceToday(),
    enabled: !!actor,
  });

  const { data: pendingLeaves } = useQuery({
    queryKey: ["pendingLeaveCount"],
    queryFn: () => actor!.getPendingLeaveCount(),
    enabled: !!actor,
  });

  const { data: allUsers } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => actor!.getAllUsers(),
    enabled: !!actor,
  });

  const { data: allLeaves } = useQuery({
    queryKey: ["allLeaves"],
    queryFn: () => actor!.getAllLeaveRequests(),
    enabled: !!actor,
  });

  const attendance = Number(attendanceToday ?? 0);
  const total = Number(totalUsers ?? 0);
  const attendanceRate = total > 0 ? Math.round((attendance / total) * 100) : 0;

  const kpis = [
    {
      label: "Total Employees",
      value: total.toString(),
      sub: "+2 this month",
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Present Today",
      value: attendance.toString(),
      sub: `${attendanceRate}% attendance rate`,
      icon: Clock,
      color: "text-accent",
      bg: "bg-accent/10",
      ring: attendanceRate,
    },
    {
      label: "Pending Leaves",
      value: Number(pendingLeaves ?? 0).toString(),
      sub: "Awaiting approval",
      icon: FileText,
      color: "text-orange-500",
      bg: "bg-orange-50",
    },
    {
      label: "Total Payroll",
      value: "$0",
      sub: "This month",
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
    },
  ];

  const recentLeaves = (allLeaves ?? []).slice(0, 5);
  const recentUsers = (allUsers ?? []).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Admin Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, color, bg, ring }) => (
          <Card key={label} className="shadow-card">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {label}
                  </p>
                  <p className={`text-3xl font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-muted-foreground">{sub}</p>
                </div>
                {ring !== undefined ? (
                  <div className="relative h-14 w-14">
                    {/* biome-ignore lint/a11y/noSvgWithoutTitle: decorative chart */}
                    <svg
                      className="h-14 w-14 -rotate-90"
                      viewBox="0 0 56 56"
                      aria-hidden="true"
                    >
                      <circle
                        cx="28"
                        cy="28"
                        r="22"
                        fill="none"
                        stroke="oklch(0.93 0.010 235)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r="22"
                        fill="none"
                        stroke="oklch(0.64 0.10 190)"
                        strokeWidth="5"
                        strokeDasharray={`${(ring / 100) * 138.2} 138.2`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-accent">
                      {ring}%
                    </span>
                  </div>
                ) : (
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}
                  >
                    <Icon className={`h-5 w-5 ${color}`} />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card className="shadow-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Recent Employees
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentUsers.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-muted-foreground">
                No employees yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {recentUsers.map((u) => (
                  <div
                    key={u.principal.toText()}
                    className="flex items-center gap-3 px-5 py-3"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                      {u.profile?.name?.[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {u.profile?.name ??
                          `${u.principal.toText().slice(0, 12)}...`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {u.profile?.department ?? "N/A"}
                      </p>
                    </div>
                    <Badge
                      variant={u.isActive ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">
                Monthly Attendance
              </CardTitle>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-3 rounded bg-accent inline-block" />{" "}
                  Present
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-3 rounded bg-destructive inline-block" />{" "}
                  Absent
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-32">
              {mockAttendanceData.map(({ month, present, absent }) => (
                <div
                  key={month}
                  className="flex-1 flex flex-col items-center gap-0.5"
                >
                  <div className="w-full flex flex-col gap-0.5">
                    <div
                      className="w-full rounded-t bg-accent transition-all"
                      style={{ height: `${(present / 100) * 96}px` }}
                    />
                    <div
                      className="w-full rounded-b bg-destructive/60 transition-all"
                      style={{ height: `${(absent / 100) * 96}px` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground mt-1">
                    {month}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Recent Leave Requests
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {recentLeaves.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              No leave requests yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Employee
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Period
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Reason
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeaves.map((l) => (
                    <tr
                      key={l.id.toString()}
                      className="border-b border-border last:border-0 hover:bg-muted/20"
                    >
                      <td className="px-5 py-3 font-medium">{`${l.employee.toText().slice(0, 12)}...`}</td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {l.startDate} - {l.endDate}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground truncate max-w-xs">
                        {l.reason}
                      </td>
                      <td className="px-5 py-3">
                        <LeaveStatusBadge status={l.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  const styles = {
    [LeaveStatus.pending]: "bg-yellow-50 text-yellow-700 border-yellow-200",
    [LeaveStatus.approved]: "bg-green-50 text-green-700 border-green-200",
    [LeaveStatus.rejected]: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
