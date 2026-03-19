import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Calendar, DollarSign, TrendingUp } from "lucide-react";
import { useActor } from "../../hooks/useActor";

export default function UserSalary() {
  const { actor } = useActor();

  const { data: salary, isLoading } = useQuery({
    queryKey: ["mySalary"],
    queryFn: () => actor!.getMySalary(),
    enabled: !!actor,
  });

  const { data: attendance = [] } = useQuery({
    queryKey: ["myAttendance"],
    queryFn: () => actor!.getMyAttendance(),
    enabled: !!actor,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!salary) {
    return (
      <div className="space-y-5">
        <h2 className="text-xl font-bold">My Salary</h2>
        <Card className="shadow-card">
          <CardContent className="py-12 text-center">
            <DollarSign className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No salary record found.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Please contact your administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const base = Number(salary.baseSalary) / 100;
  const dailyRate = attendance.length > 0 ? base / 30 : 0;
  const earned = dailyRate * attendance.length;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">My Salary</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50">
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Base Salary
                </p>
                <p className="text-2xl font-bold text-foreground">
                  ${base.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">Per month</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Days Attended
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {attendance.length}
                </p>
                <p className="text-xs text-muted-foreground">All time</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10">
                <TrendingUp className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Est. Earned
                </p>
                <p className="text-2xl font-bold text-foreground">
                  ${earned.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Based on attendance
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-5 space-y-4">
          <h3 className="font-semibold text-foreground">Salary Breakdown</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">
                Base monthly salary
              </span>
              <span className="text-sm font-semibold">${base.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">
                Daily rate (base / 30)
              </span>
              <span className="text-sm font-semibold">
                ${dailyRate.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">
                Days attended
              </span>
              <span className="text-sm font-semibold">{attendance.length}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm font-semibold text-foreground">
                Estimated earnings
              </span>
              <span className="text-lg font-bold text-green-600">
                ${earned.toFixed(2)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
