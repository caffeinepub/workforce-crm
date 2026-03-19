import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DollarSign, Edit } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { UserInfo } from "../../backend";
import { useActor } from "../../hooks/useActor";

export default function AdminPayroll() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [editUser, setEditUser] = useState<UserInfo | null>(null);
  const [salaryInput, setSalaryInput] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => actor!.getAllUsers(),
    enabled: !!actor,
  });

  const { data: salaries = {} } = useQuery({
    queryKey: ["allSalaries", users],
    queryFn: async () => {
      const map: Record<
        string,
        { baseSalary: bigint; attendanceDays: bigint } | null
      > = {};
      await Promise.all(
        users.map(async (u) => {
          try {
            const report = await actor!.getSalaryReport(u.principal);
            map[u.principal.toText()] = report;
          } catch {
            map[u.principal.toText()] = null;
          }
        }),
      );
      return map;
    },
    enabled: !!actor && users.length > 0,
  });

  const setSalaryMutation = useMutation({
    mutationFn: async () => {
      if (!editUser) return;
      await actor!.setSalary(
        editUser.principal,
        BigInt(Math.round(Number.parseFloat(salaryInput) * 100)),
      );
    },
    onSuccess: () => {
      toast.success("Salary updated");
      qc.invalidateQueries({ queryKey: ["allSalaries"] });
      setEditUser(null);
    },
    onError: () => toast.error("Failed to update salary"),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Payroll & Reports</h2>
        <p className="text-sm text-muted-foreground">
          Set and view employee salary details
        </p>
      </div>

      <Card className="shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Salary Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : users.length === 0 ? (
            <p className="text-center py-12 text-muted-foreground">
              No employees yet.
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
                      Department
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Base Salary
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Days Attended
                    </th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const report = salaries[u.principal.toText()];
                    return (
                      <tr
                        key={u.principal.toText()}
                        className="border-b border-border last:border-0 hover:bg-muted/20"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                              {u.profile?.name?.[0]?.toUpperCase() ?? "?"}
                            </div>
                            <span className="font-medium">
                              {u.profile?.name ?? "Unknown"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {u.profile?.department ?? "-"}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1 text-green-600 font-semibold">
                            <DollarSign className="h-3 w-3" />
                            {report
                              ? (Number(report.baseSalary) / 100).toFixed(2)
                              : "\u2014"}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {report
                            ? Number(report.attendanceDays).toString()
                            : "\u2014"}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => {
                                setEditUser(u);
                                setSalaryInput(
                                  report
                                    ? (Number(report.baseSalary) / 100).toFixed(
                                        2,
                                      )
                                    : "",
                                );
                              }}
                            >
                              <Edit className="h-3 w-3 mr-1" /> Set Salary
                            </Button>
                          </div>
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

      <Dialog open={!!editUser} onOpenChange={(o) => !o && setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Salary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Employee: <strong>{editUser?.profile?.name ?? "Unknown"}</strong>
            </p>
            <div className="space-y-2">
              <Label>Base Salary (USD)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  type="number"
                  placeholder="0.00"
                  value={salaryInput}
                  onChange={(e) => setSalaryInput(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => setSalaryMutation.mutate()}
              disabled={setSalaryMutation.isPending || !salaryInput}
            >
              Save Salary
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
