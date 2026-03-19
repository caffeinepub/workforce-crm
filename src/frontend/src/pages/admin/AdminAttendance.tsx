import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";
import { useActor } from "../../hooks/useActor";

function formatTime(ns?: bigint) {
  if (!ns) return "-";
  return new Date(Number(ns) / 1_000_000).toLocaleTimeString();
}

export default function AdminAttendance() {
  const { actor } = useActor();
  const [search, setSearch] = useState("");

  const { data: users = [] } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => actor!.getAllUsers(),
    enabled: !!actor,
  });

  const { data: attendance = [], isLoading } = useQuery({
    queryKey: ["allAttendance", users],
    queryFn: async () => {
      const results = await Promise.all(
        users.map(async (u) => {
          const records = await actor!.getUserAttendance(u.principal);
          return records.map((r) => ({ ...r, user: u }));
        }),
      );
      return results.flat();
    },
    enabled: !!actor && users.length > 0,
  });

  const filtered = attendance.filter((r) => {
    const name = r.user.profile?.name ?? "";
    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      r.date.includes(search)
    );
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Attendance Records</h2>
        <p className="text-sm text-muted-foreground">
          View all employee clock-in and clock-out times
        </p>
      </div>

      <Card className="shadow-card">
        <CardHeader className="pb-3">
          <div className="relative max-w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center py-12 text-muted-foreground">
              No attendance records found.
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
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => {
                    const duration =
                      r.clockIn && r.clockOut
                        ? `${Math.round((Number(r.clockOut) - Number(r.clockIn)) / 3_600_000_000_000)}h`
                        : "-";
                    return (
                      <tr
                        key={`${r.user.principal.toText()}-${r.date}`}
                        className="border-b border-border last:border-0 hover:bg-muted/20"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                              {r.user.profile?.name?.[0]?.toUpperCase() ?? "?"}
                            </div>
                            <span className="font-medium">
                              {r.user.profile?.name ?? "Unknown"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {r.date}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {formatTime(r.clockIn)}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {formatTime(r.clockOut)}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {duration}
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
