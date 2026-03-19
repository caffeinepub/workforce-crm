import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { useActor } from "../../hooks/useActor";

function formatTime(ns?: bigint) {
  if (!ns) return "-";
  return new Date(Number(ns) / 1_000_000).toLocaleTimeString();
}

export default function UserAttendanceHistory() {
  const { actor } = useActor();

  const { data: attendance = [], isLoading } = useQuery({
    queryKey: ["myAttendance"],
    queryFn: () => actor!.getMyAttendance(),
    enabled: !!actor,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Clock className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Attendance History</h2>
          <p className="text-sm text-muted-foreground">
            {attendance.length} records total
          </p>
        </div>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : attendance.length === 0 ? (
            <p className="text-center py-12 text-muted-foreground">
              No attendance records yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Date
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Clock In
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Clock Out
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Duration
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...attendance].reverse().map((r) => {
                    const durationMs =
                      r.clockIn && r.clockOut
                        ? Number(r.clockOut - r.clockIn) / 1_000_000
                        : null;
                    const durationStr = durationMs
                      ? `${Math.floor(durationMs / 3600000)}h ${Math.floor((durationMs % 3600000) / 60000)}m`
                      : "-";
                    return (
                      <tr
                        key={r.date}
                        className="border-b border-border last:border-0 hover:bg-muted/20"
                      >
                        <td className="px-5 py-3 font-medium">{r.date}</td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {formatTime(r.clockIn)}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {formatTime(r.clockOut)}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {durationStr}
                        </td>
                        <td className="px-5 py-3">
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
