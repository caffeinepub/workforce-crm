import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, CheckCircle, Clock, LogIn, LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useActor } from "../../hooks/useActor";
import { LeaveStatusBadge } from "../admin/AdminDashboard";

function formatTime(ns: bigint) {
  return new Date(Number(ns) / 1_000_000).toLocaleTimeString();
}

export default function UserDashboard() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [now] = useState(new Date());

  const { data: attendance = [] } = useQuery({
    queryKey: ["myAttendance"],
    queryFn: () => actor!.getMyAttendance(),
    enabled: !!actor,
  });

  const { data: leaves = [] } = useQuery({
    queryKey: ["myLeaves"],
    queryFn: () => actor!.getMyLeaveRequests(),
    enabled: !!actor,
  });

  const todayStr = now.toISOString().split("T")[0];
  const todayRecord = attendance.find((r) => r.date === todayStr);
  const isClockedIn = !!todayRecord?.clockIn && !todayRecord?.clockOut;
  const isClockedOut = !!todayRecord?.clockOut;

  const clockInMutation = useMutation({
    mutationFn: () => actor!.clockIn(),
    onSuccess: () => {
      toast.success("Clocked in successfully!");
      qc.invalidateQueries({ queryKey: ["myAttendance"] });
    },
    onError: (e: unknown) =>
      toast.error((e as Error)?.message ?? "Clock in failed"),
  });

  const clockOutMutation = useMutation({
    mutationFn: () => actor!.clockOut(),
    onSuccess: () => {
      toast.success("Clocked out successfully!");
      qc.invalidateQueries({ queryKey: ["myAttendance"] });
    },
    onError: (e: unknown) =>
      toast.error((e as Error)?.message ?? "Clock out failed"),
  });

  const pendingLeaves = leaves.filter((l) => l.status === "pending");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">My Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {now.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      <Card className="shadow-card border-2 border-primary/20">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Clock className="h-10 w-10 text-primary" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-3xl font-bold text-foreground">
                {now.toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {isClockedOut
                  ? `Clocked out at ${formatTime(todayRecord!.clockOut!)}`
                  : isClockedIn
                    ? `Clocked in at ${formatTime(todayRecord!.clockIn!)}`
                    : "Not clocked in today"}
              </p>
            </div>
            <div className="flex gap-3">
              {!isClockedIn && !isClockedOut && (
                <Button
                  onClick={() => clockInMutation.mutate()}
                  disabled={clockInMutation.isPending}
                  className="gap-2"
                >
                  <LogIn className="h-4 w-4" /> Clock In
                </Button>
              )}
              {isClockedIn && (
                <Button
                  onClick={() => clockOutMutation.mutate()}
                  disabled={clockOutMutation.isPending}
                  variant="destructive"
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" /> Clock Out
                </Button>
              )}
              {isClockedOut && (
                <div className="flex items-center gap-2 text-green-600 font-semibold">
                  <CheckCircle className="h-5 w-5" /> Done for today
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Days Attended
            </p>
            <p className="text-3xl font-bold text-primary mt-1">
              {attendance.length}
            </p>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Pending Leaves
            </p>
            <p className="text-3xl font-bold text-orange-500 mt-1">
              {pendingLeaves.length}
            </p>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Leave Requests
            </p>
            <p className="text-3xl font-bold text-foreground mt-1">
              {leaves.length}
            </p>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold">
              Recent Attendance
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {attendance.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">
              No attendance records yet. Clock in to start!
            </p>
          ) : (
            <div className="divide-y divide-border">
              {attendance
                .slice(-5)
                .reverse()
                .map((r) => (
                  <div
                    key={r.date}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{r.date}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.clockIn
                          ? `In: ${formatTime(r.clockIn)}`
                          : "No clock-in"}
                        {r.clockOut
                          ? ` \u00b7 Out: ${formatTime(r.clockOut)}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        r.clockOut
                          ? "bg-green-50 text-green-700"
                          : r.clockIn
                            ? "bg-yellow-50 text-yellow-700"
                            : "bg-red-50 text-red-700"
                      }`}
                    >
                      {r.clockOut
                        ? "Complete"
                        : r.clockIn
                          ? "In Progress"
                          : "Absent"}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {leaves.length > 0 && (
        <Card className="shadow-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              My Leave Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {leaves
                .slice(-3)
                .reverse()
                .map((l) => (
                  <div
                    key={l.id.toString()}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {l.startDate} - {l.endDate}
                      </p>
                      <p className="text-xs text-muted-foreground truncate max-w-xs">
                        {l.reason}
                      </p>
                    </div>
                    <LeaveStatusBadge status={l.status} />
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
