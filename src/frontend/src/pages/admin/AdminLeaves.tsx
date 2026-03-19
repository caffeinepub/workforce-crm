import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { LeaveStatus } from "../../backend";
import { useActor } from "../../hooks/useActor";
import { LeaveStatusBadge } from "./AdminDashboard";

export default function AdminLeaves() {
  const { actor } = useActor();
  const qc = useQueryClient();

  const { data: leaves = [], isLoading } = useQuery({
    queryKey: ["allLeaves"],
    queryFn: () => actor!.getAllLeaveRequests(),
    enabled: !!actor,
  });

  const approveMutation = useMutation({
    mutationFn: (id: bigint) => actor!.approveLeaveRequest(id),
    onSuccess: () => {
      toast.success("Leave approved");
      qc.invalidateQueries({ queryKey: ["allLeaves"] });
      qc.invalidateQueries({ queryKey: ["pendingLeaveCount"] });
    },
    onError: () => toast.error("Failed to approve"),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: bigint) => actor!.rejectLeaveRequest(id),
    onSuccess: () => {
      toast.success("Leave rejected");
      qc.invalidateQueries({ queryKey: ["allLeaves"] });
      qc.invalidateQueries({ queryKey: ["pendingLeaveCount"] });
    },
    onError: () => toast.error("Failed to reject"),
  });

  const pending = leaves.filter((l) => l.status === LeaveStatus.pending);
  const others = leaves.filter((l) => l.status !== LeaveStatus.pending);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Leave Management</h2>
        <p className="text-sm text-muted-foreground">
          {pending.length} pending request{pending.length !== 1 ? "s" : ""}{" "}
          awaiting approval
        </p>
      </div>

      <Card className="shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            All Leave Requests
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : leaves.length === 0 ? (
            <p className="text-center py-12 text-muted-foreground">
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
                      Start
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      End
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Reason
                    </th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Status
                    </th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground">
                      Decision
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...pending, ...others].map((l) => (
                    <tr
                      key={l.id.toString()}
                      className="border-b border-border last:border-0 hover:bg-muted/20"
                    >
                      <td className="px-5 py-3 font-medium">{`${l.employee.toText().slice(0, 14)}...`}</td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {l.startDate}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {l.endDate}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground max-w-xs truncate">
                        {l.reason}
                      </td>
                      <td className="px-5 py-3">
                        <LeaveStatusBadge status={l.status} />
                      </td>
                      <td className="px-5 py-3">
                        {l.status === LeaveStatus.pending ? (
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              className="h-7 text-xs bg-green-600 hover:bg-green-700"
                              onClick={() => approveMutation.mutate(l.id)}
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" /> Yes
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7 text-xs"
                              onClick={() => rejectMutation.mutate(l.id)}
                              disabled={rejectMutation.isPending}
                            >
                              <XCircle className="h-3 w-3 mr-1" /> No
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <Badge
                              variant={
                                l.status === LeaveStatus.approved
                                  ? "default"
                                  : "destructive"
                              }
                              className="text-xs"
                            >
                              {l.status === LeaveStatus.approved
                                ? "Approved"
                                : "Rejected"}
                            </Badge>
                          </div>
                        )}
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
