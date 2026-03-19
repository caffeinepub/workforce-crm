import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  Clock,
  DollarSign,
  Edit,
  Loader2,
  Search,
  Shield,
  UserPlus,
  UserX,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { LeaveStatus, UserRole } from "../../backend";
import type { UserInfo } from "../../backend";
import { useActor } from "../../hooks/useActor";

// ApprovalStatus uses same string values as LeaveStatus at runtime
const APPROVAL = {
  pending: LeaveStatus.pending,
  approved: LeaveStatus.approved,
  rejected: LeaveStatus.rejected,
} as const;

interface AddEmployeeForm {
  principalId: string;
  name: string;
  role: string;
}

const defaultForm: AddEmployeeForm = {
  principalId: "",
  name: "",
  role: "user",
};

export default function AdminEmployees() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editUser, setEditUser] = useState<UserInfo | null>(null);
  const [newRole, setNewRole] = useState<string>("");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<AddEmployeeForm>(defaultForm);
  const [principalError, setPrincipalError] = useState("");
  const [approveRole, setApproveRole] = useState<Record<string, string>>({});
  const [salaryUser, setSalaryUser] = useState<UserInfo | null>(null);
  const [salaryInput, setSalaryInput] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => actor!.getAllUsers(),
    enabled: !!actor,
  });

  const { data: pendingApprovals = [], isLoading: pendingLoading } = useQuery({
    queryKey: ["pendingApprovals"],
    queryFn: () => actor!.listApprovals(),
    enabled: !!actor,
    refetchInterval: 10000,
  });

  const { data: salaries = {} } = useQuery({
    queryKey: ["allSalaries", users.map((u) => u.principal.toText()).join(",")],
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

  const pendingUsers = pendingApprovals.filter(
    (a) => (a.status as unknown as string) === APPROVAL.pending,
  );

  const updateRoleMutation = useMutation({
    mutationFn: async ({ user, role }: { user: UserInfo; role: string }) => {
      await actor!.updateUserRole(
        user.principal,
        role === "admin" ? UserRole.admin : UserRole.user,
      );
    },
    onSuccess: () => {
      toast.success("Role updated successfully");
      qc.invalidateQueries({ queryKey: ["allUsers"] });
      setEditUser(null);
    },
    onError: () => toast.error("Failed to update role"),
  });

  const deactivateMutation = useMutation({
    mutationFn: (u: UserInfo) => actor!.deactivateUser(u.principal),
    onSuccess: () => {
      toast.success("User deactivated");
      qc.invalidateQueries({ queryKey: ["allUsers"] });
    },
    onError: () => toast.error("Failed to deactivate user"),
  });

  const activateMutation = useMutation({
    mutationFn: (u: UserInfo) => actor!.activateUser(u.principal),
    onSuccess: () => {
      toast.success("User activated");
      qc.invalidateQueries({ queryKey: ["allUsers"] });
    },
    onError: () => toast.error("Failed to activate user"),
  });

  const addEmployeeMutation = useMutation({
    mutationFn: async (data: AddEmployeeForm) => {
      let principal: Principal;
      try {
        principal = Principal.fromText(data.principalId.trim());
      } catch {
        throw new Error("invalid-principal");
      }
      const role = data.role === "admin" ? UserRole.admin : UserRole.user;
      await actor!.assignCallerUserRole(principal, role);
    },
    onSuccess: () => {
      toast.success("Employee added successfully");
      qc.invalidateQueries({ queryKey: ["allUsers"] });
      setAddOpen(false);
      setForm(defaultForm);
      setPrincipalError("");
    },
    onError: (err: Error) => {
      if (err.message === "invalid-principal") {
        setPrincipalError(
          "Invalid Principal ID format. Please check and try again.",
        );
      } else {
        toast.error("Failed to add employee");
      }
    },
  });

  const approveMutation = useMutation({
    mutationFn: async ({
      principal,
      role,
    }: { principal: Principal; role: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await actor!.setApproval(principal, LeaveStatus.approved as any);
      await actor!.assignCallerUserRole(
        principal,
        role === "admin" ? UserRole.admin : UserRole.user,
      );
    },
    onSuccess: () => {
      toast.success("Employee approved and added");
      qc.invalidateQueries({ queryKey: ["pendingApprovals"] });
      qc.invalidateQueries({ queryKey: ["allUsers"] });
    },
    onError: () => toast.error("Failed to approve employee"),
  });

  const rejectMutation = useMutation({
    mutationFn: async (principal: Principal) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await actor!.setApproval(principal, LeaveStatus.rejected as any);
    },
    onSuccess: () => {
      toast.success("Registration rejected");
      qc.invalidateQueries({ queryKey: ["pendingApprovals"] });
    },
    onError: () => toast.error("Failed to reject registration"),
  });

  const setSalaryMutation = useMutation({
    mutationFn: async () => {
      if (!salaryUser) return;
      await actor!.setSalary(
        salaryUser.principal,
        BigInt(Math.round(Number.parseFloat(salaryInput) * 100)),
      );
    },
    onSuccess: () => {
      toast.success("Salary updated");
      qc.invalidateQueries({ queryKey: ["allSalaries"] });
      setSalaryUser(null);
    },
    onError: () => toast.error("Failed to update salary"),
  });

  const handleAddSubmit = () => {
    setPrincipalError("");
    if (!form.principalId.trim()) {
      setPrincipalError("Principal ID is required.");
      return;
    }
    addEmployeeMutation.mutate(form);
  };

  const filtered = users.filter((u) => {
    const name = u.profile?.name ?? "";
    const dept = u.profile?.department ?? "";
    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      dept.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Employees</h2>
          <p className="text-sm text-muted-foreground">
            Manage employee accounts and roles
          </p>
        </div>
        <Button
          data-ocid="employees.add_button"
          onClick={() => {
            setForm(defaultForm);
            setPrincipalError("");
            setAddOpen(true);
          }}
          className="flex-shrink-0"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Add Employee
        </Button>
      </div>

      <Tabs defaultValue="employees">
        <TabsList>
          <TabsTrigger value="employees">
            Employees ({users.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="relative">
            Pending Registrations
            {pendingUsers.length > 0 && (
              <span className="ml-2 inline-flex items-center justify-center h-5 w-5 rounded-full bg-amber-500 text-white text-xs font-bold">
                {pendingUsers.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Employees Tab */}
        <TabsContent value="employees">
          <Card className="shadow-card">
            <CardHeader className="pb-3">
              <div className="relative max-w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  data-ocid="employees.search_input"
                  placeholder="Search employees..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div
                  className="flex justify-center py-12"
                  data-ocid="employees.loading_state"
                >
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : filtered.length === 0 ? (
                <p
                  className="text-center py-12 text-muted-foreground"
                  data-ocid="employees.empty_state"
                >
                  No employees found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" data-ocid="employees.table">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Name
                        </th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Department
                        </th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Position
                        </th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Role
                        </th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Salary
                        </th>
                        <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Status
                        </th>
                        <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((u, idx) => {
                        const report = salaries[u.principal.toText()];
                        return (
                          <tr
                            key={u.principal.toText()}
                            data-ocid={`employees.item.${idx + 1}`}
                            className="border-b border-border last:border-0 hover:bg-muted/20"
                          >
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold flex-shrink-0">
                                  {u.profile?.name?.[0]?.toUpperCase() ?? "?"}
                                </div>
                                <div>
                                  <p className="font-medium">
                                    {u.profile?.name ?? "Unnamed"}
                                  </p>
                                  <p className="text-xs text-muted-foreground">{`${u.principal.toText().slice(0, 16)}...`}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3 text-muted-foreground">
                              {u.profile?.department ?? "-"}
                            </td>
                            <td className="px-5 py-3 text-muted-foreground">
                              {u.profile?.position ?? "-"}
                            </td>
                            <td className="px-5 py-3">
                              <Badge
                                variant={
                                  u.role === UserRole.admin
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {u.role}
                              </Badge>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-1 text-green-600 font-semibold text-sm">
                                <DollarSign className="h-3 w-3" />
                                {report ? (
                                  (Number(report.baseSalary) / 100).toFixed(2)
                                ) : (
                                  <span className="text-muted-foreground font-normal">
                                    Not set
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <Badge
                                variant={u.isActive ? "default" : "destructive"}
                                className="text-xs"
                              >
                                {u.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={() => {
                                    setSalaryUser(u);
                                    setSalaryInput(
                                      report
                                        ? (
                                            Number(report.baseSalary) / 100
                                          ).toFixed(2)
                                        : "",
                                    );
                                  }}
                                >
                                  <Edit className="h-3 w-3 mr-1" /> Salary
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  data-ocid={`employees.edit_button.${idx + 1}`}
                                  onClick={() => {
                                    setEditUser(u);
                                    setNewRole(u.role);
                                  }}
                                >
                                  <Shield className="h-3 w-3 mr-1" /> Role
                                </Button>
                                <Button
                                  size="sm"
                                  variant={
                                    u.isActive ? "destructive" : "default"
                                  }
                                  className="h-7 text-xs"
                                  data-ocid={`employees.delete_button.${idx + 1}`}
                                  onClick={() =>
                                    u.isActive
                                      ? deactivateMutation.mutate(u)
                                      : activateMutation.mutate(u)
                                  }
                                >
                                  <UserX className="h-3 w-3 mr-1" />
                                  {u.isActive ? "Deactivate" : "Activate"}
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
        </TabsContent>

        {/* Pending Registrations Tab */}
        <TabsContent value="pending">
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <p className="text-sm text-muted-foreground">
                These employees logged in and are waiting for you to approve
                their access. Select their role and click Approve.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {pendingLoading ? (
                <div className="flex justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : pendingUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
                  <Clock className="h-8 w-8" />
                  <p className="text-sm">No pending registrations</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {pendingUsers.map((approval, idx) => {
                    const pid = approval.principal.toText();
                    const selectedRole = approveRole[pid] ?? "user";
                    return (
                      <div
                        key={pid}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-sm font-bold flex-shrink-0">
                            {idx + 1}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                              Principal ID
                            </p>
                            <p className="text-sm font-mono truncate">{pid}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Select
                            value={selectedRole}
                            onValueChange={(val) =>
                              setApproveRole((prev) => ({
                                ...prev,
                                [pid]: val,
                              }))
                            }
                          >
                            <SelectTrigger className="h-8 w-28 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">Employee</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            className="h-8 text-xs bg-green-600 hover:bg-green-700"
                            onClick={() =>
                              approveMutation.mutate({
                                principal: approval.principal,
                                role: selectedRole,
                              })
                            }
                            disabled={approveMutation.isPending}
                          >
                            <CheckCircle className="h-3 w-3 mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 text-xs"
                            onClick={() =>
                              rejectMutation.mutate(approval.principal)
                            }
                            disabled={rejectMutation.isPending}
                          >
                            <XCircle className="h-3 w-3 mr-1" /> Reject
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Salary Edit Dialog */}
      <Dialog
        open={!!salaryUser}
        onOpenChange={(o) => !o && setSalaryUser(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Salary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Employee:{" "}
              <strong>{salaryUser?.profile?.name ?? "Unknown"}</strong>
            </p>
            <div className="space-y-2">
              <Label>Base Salary (₹)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                  ₹
                </span>
                <Input
                  className="pl-8"
                  type="number"
                  placeholder="0.00"
                  value={salaryInput}
                  onChange={(e) => setSalaryInput(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSalaryUser(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => setSalaryMutation.mutate()}
              disabled={setSalaryMutation.isPending || !salaryInput}
            >
              {setSalaryMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Salary"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Employee Dialog */}
      <Dialog
        open={addOpen}
        onOpenChange={(o) => {
          if (!addEmployeeMutation.isPending) {
            setAddOpen(o);
            if (!o) setPrincipalError("");
          }
        }}
      >
        <DialogContent data-ocid="employees.dialog">
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Enter the employee's Internet Identity Principal ID to grant them
              access. They can complete their profile after first login.
            </p>
            <div className="space-y-2">
              <Label htmlFor="principalId">
                Principal ID <span className="text-destructive">*</span>
              </Label>
              <Input
                id="principalId"
                data-ocid="employees.input"
                placeholder="e.g. aaaaa-bbbbb-ccccc-ddddd-eee"
                value={form.principalId}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, principalId: e.target.value }));
                  if (principalError) setPrincipalError("");
                }}
              />
              {principalError && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="employees.error_state"
                >
                  {principalError}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="empName">Display Name (optional)</Label>
              <Input
                id="empName"
                placeholder="Full name"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <p className="text-xs text-muted-foreground">
                For your reference only -- the employee sets their own profile.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={form.role}
                onValueChange={(val) =>
                  setForm((prev) => ({ ...prev, role: val }))
                }
              >
                <SelectTrigger data-ocid="employees.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Employee</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              data-ocid="employees.cancel_button"
              onClick={() => {
                setAddOpen(false);
                setPrincipalError("");
              }}
              disabled={addEmployeeMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              data-ocid="employees.submit_button"
              onClick={handleAddSubmit}
              disabled={addEmployeeMutation.isPending}
            >
              {addEmployeeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>Add Employee</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog open={!!editUser} onOpenChange={(o) => !o && setEditUser(null)}>
        <DialogContent data-ocid="employees.modal">
          <DialogHeader>
            <DialogTitle>Update Role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Employee: <strong>{editUser?.profile?.name ?? "Unknown"}</strong>
            </p>
            <div className="space-y-2">
              <Label>New Role</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Employee</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                editUser &&
                updateRoleMutation.mutate({ user: editUser, role: newRole })
              }
              disabled={updateRoleMutation.isPending}
            >
              {updateRoleMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Role"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
