import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings2, UserPlus, UsersRound } from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { getRequestErrorMessage } from "../../lib/request-errors";
import { cn, formatDateTime, riskTone } from "../../lib/utils";

const createEmployeeSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  department: z.string().max(80).optional()
});

const editEmployeeSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  department: z.string().max(80).optional()
});

const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters")
});

type CreateEmployeeValues = z.infer<typeof createEmployeeSchema>;
type EditEmployeeValues = z.infer<typeof editEmployeeSchema>;
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const EmployeeManagementPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const pageSize = 10;
  const deferredSearch = useDeferredValue(search.trim());
  const employeesQuery = useQuery({
    queryKey: ["admin-employees", page, pageSize, deferredSearch],
    queryFn: () =>
      api.adminEmployees({
        page,
        pageSize,
        search: deferredSearch || undefined
      }),
    placeholderData: keepPreviousData
  });

  const createForm = useForm<CreateEmployeeValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      department: ""
    }
  });
  const editForm = useForm<EditEmployeeValues>({
    resolver: zodResolver(editEmployeeSchema),
    defaultValues: {
      fullName: "",
      department: ""
    }
  });
  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: ""
    }
  });

  const selectedEmployee =
    employeesQuery.data?.employees.find((employee) => employee.id === selectedEmployeeId) ?? null;

  useEffect(() => {
    const firstEmployee = employeesQuery.data?.employees[0] ?? null;

    if (!firstEmployee) {
      if (selectedEmployeeId) {
        setSelectedEmployeeId(null);
      }
      return;
    }

    if (!selectedEmployee) {
      setSelectedEmployeeId(firstEmployee.id);
    }
  }, [employeesQuery.data?.employees, selectedEmployee, selectedEmployeeId]);

  useEffect(() => {
    if (selectedEmployee) {
      editForm.reset({
        fullName: selectedEmployee.fullName,
        department: selectedEmployee.department ?? ""
      });
      resetForm.reset({
        password: ""
      });
    }
  }, [editForm, resetForm, selectedEmployee]);

  const invalidateAdminData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-employees"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] })
    ]);
  };

  const createEmployeeMutation = useMutation({
    mutationFn: api.createEmployee,
    onSuccess: async () => {
      createForm.reset();
      await invalidateAdminData();
      toast.success("Employee account created");
      setPage(1);
    },
    onError: (error) => {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Employee creation",
          fallback: "Unable to create employee."
        })
      );
    }
  });

  const updateEmployeeMutation = useMutation({
    mutationFn: async (values: EditEmployeeValues) => {
      if (!selectedEmployeeId) {
        throw new Error("Select an employee to update");
      }

      return api.updateEmployee(selectedEmployeeId, values);
    },
    onSuccess: async () => {
      await invalidateAdminData();
      toast.success("Employee updated");
    },
    onError: (error) => {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Employee update",
          fallback: "Unable to update employee."
        })
      );
    }
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async (values: ResetPasswordValues) => {
      if (!selectedEmployeeId) {
        throw new Error("Select an employee to reset");
      }

      return api.resetEmployeePassword(selectedEmployeeId, values);
    },
    onSuccess: async () => {
      resetForm.reset();
      await invalidateAdminData();
      toast.success("Password reset");
    },
    onError: (error) => {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Password reset",
          fallback: "Unable to reset password."
        })
      );
    }
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEmployeeId) {
        throw new Error("Select an employee to deactivate");
      }

      return api.deactivateEmployee(selectedEmployeeId);
    },
    onSuccess: async () => {
      await invalidateAdminData();
      toast.success("Employee deactivated");
    },
    onError: (error) => {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Employee deactivation",
          fallback: "Unable to deactivate employee."
        })
      );
    }
  });

  if (employeesQuery.isLoading && !employeesQuery.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-72" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (employeesQuery.isError || !employeesQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load employee management.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[0.95fr,1.05fr]">
        <Card className="space-y-5">
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 text-brand" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Add employee
              </p>
              <h1 className="mt-2 text-3xl">Create assigned employee accounts</h1>
            </div>
          </div>

          <form
            onSubmit={createForm.handleSubmit((values) => createEmployeeMutation.mutate(values))}
            className="space-y-4"
          >
            <Input
              label="Full name"
              placeholder="Ada Lovelace"
              {...createForm.register("fullName")}
              error={createForm.formState.errors.fullName?.message}
            />
            <Input
              label="Email"
              placeholder="employee@company.com"
              {...createForm.register("email")}
              error={createForm.formState.errors.email?.message}
            />
            <Input
              label="Temporary password"
              type="password"
              placeholder="Create a strong password"
              {...createForm.register("password")}
              error={createForm.formState.errors.password?.message}
            />
            <Input
              label="Department"
              placeholder="People Ops"
              {...createForm.register("department")}
              error={createForm.formState.errors.department?.message}
            />
            <Button type="submit" className="w-full" disabled={createEmployeeMutation.isPending}>
              {createEmployeeMutation.isPending ? "Creating..." : "Create employee"}
            </Button>
          </form>
        </Card>

        <Card className="space-y-5">
          <div className="flex items-center gap-3">
            <UsersRound className="h-5 w-5 text-brand" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Employee directory
              </p>
              <h2 className="mt-2 text-3xl">Search and manage employees</h2>
            </div>
          </div>

          <Input
            placeholder="Search by name, email, or department"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />

          <div className="space-y-3 md:hidden">
            {employeesQuery.data.employees.map((employee) => (
              <button
                key={employee.id}
                type="button"
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition",
                  selectedEmployeeId === employee.id
                    ? "border-brand/35 bg-brand/5"
                    : "border-border/70 bg-panelAlt/60 hover:bg-panelAlt"
                )}
                onClick={() => setSelectedEmployeeId(employee.id)}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{employee.fullName}</p>
                    <p className="break-all text-sm text-muted">{employee.email}</p>
                  </div>
                  <Badge className={riskTone(employee.latestBurnoutRisk)}>
                    {employee.latestBurnoutRisk}
                  </Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>{employee.department ?? "No department"}</span>
                  <span>{employee.status}</span>
                </div>
                <Link
                  to={`/app/admin/employees/${employee.id}`}
                  className="mt-3 inline-flex text-sm font-semibold text-brand"
                >
                  View profile
                </Link>
              </button>
            ))}
          </div>

          <div className="hidden max-w-full overflow-x-auto md:block">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 text-muted">
                  <th className="pb-3 pr-4 font-medium">Employee</th>
                  <th className="pb-3 pr-4 font-medium">Department</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 pr-4 font-medium">Latest risk</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {employeesQuery.data.employees.map((employee) => (
                  <tr
                    key={employee.id}
                    className={cn(
                      "border-b border-border/50 transition hover:bg-panelAlt/60",
                      selectedEmployeeId === employee.id && "bg-brand/5"
                    )}
                  >
                    <td className="py-4 pr-4">
                      <button
                        type="button"
                        className="min-w-0 text-left"
                        onClick={() => setSelectedEmployeeId(employee.id)}
                      >
                        <p className="break-words font-semibold">{employee.fullName}</p>
                        <p className="break-all text-muted">{employee.email}</p>
                      </button>
                    </td>
                    <td className="py-4 pr-4 text-muted">
                      <span className="break-words">{employee.department ?? "No department"}</span>
                    </td>
                    <td className="py-4 pr-4">
                      <Badge>{employee.status}</Badge>
                    </td>
                    <td className="py-4 pr-4">
                      <Badge className={riskTone(employee.latestBurnoutRisk)}>
                        {employee.latestBurnoutRisk}
                      </Badge>
                    </td>
                    <td className="py-4">
                      <Link to={`/app/admin/employees/${employee.id}`} className="font-semibold text-brand">
                        View profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            page={employeesQuery.data.pagination.page}
            totalPages={employeesQuery.data.pagination.totalPages}
            total={employeesQuery.data.pagination.total}
            isFetching={employeesQuery.isFetching}
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() =>
              setPage((current) =>
                employeesQuery.data?.pagination.hasNextPage ? current + 1 : current
              )
            }
          />
        </Card>
      </div>

      <Card className="space-y-5">
        <div className="flex items-center gap-3">
          <Settings2 className="h-5 w-5 text-brand" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              Manage selected employee
            </p>
            <h2 className="mt-2 text-3xl">
              {selectedEmployee ? selectedEmployee.fullName : "Select an employee from the directory"}
            </h2>
          </div>
        </div>

        {selectedEmployee ? (
          <div className="grid gap-5 xl:grid-cols-[0.9fr,0.55fr,0.55fr]">
            <div className="space-y-4 rounded-3xl border border-border/70 bg-panelAlt/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all font-semibold">{selectedEmployee.email}</p>
                  <p className="text-sm text-muted">
                    Latest check-in {formatDateTime(selectedEmployee.latestCheckInAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge>{selectedEmployee.status}</Badge>
                  <Badge className={riskTone(selectedEmployee.latestBurnoutRisk)}>
                    {selectedEmployee.latestBurnoutRisk}
                  </Badge>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-border/70 bg-panel p-4">
                  <p className="text-sm text-muted">Department</p>
                  <p className="mt-2 text-xl font-semibold">
                    {selectedEmployee.department ?? "Not assigned"}
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-panel p-4">
                  <p className="text-sm text-muted">Check-ins</p>
                  <p className="mt-2 text-xl font-semibold">{selectedEmployee.totalCheckIns}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-panel p-4">
                  <p className="text-sm text-muted">Wellbeing score</p>
                  <p className="mt-2 text-xl font-semibold">
                    {selectedEmployee.latestWellbeingScore ?? "No data"}
                  </p>
                </div>
              </div>

              <Link
                to={`/app/admin/employees/${selectedEmployee.id}`}
                className="inline-flex items-center rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white"
              >
                Open full employee profile
              </Link>
            </div>

            <form
              onSubmit={editForm.handleSubmit((values) => updateEmployeeMutation.mutate(values))}
              className="space-y-4 rounded-3xl border border-border/70 p-5"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                Edit employee
              </p>
              <Input
                label="Full name"
                {...editForm.register("fullName")}
                error={editForm.formState.errors.fullName?.message}
              />
              <Input
                label="Department"
                {...editForm.register("department")}
                error={editForm.formState.errors.department?.message}
              />
              <Button type="submit" className="w-full" disabled={updateEmployeeMutation.isPending}>
                {updateEmployeeMutation.isPending ? "Saving..." : "Save changes"}
              </Button>
            </form>

            <div className="space-y-4 rounded-3xl border border-border/70 p-5">
              <form
                onSubmit={resetForm.handleSubmit((values) => resetPasswordMutation.mutate(values))}
                className="space-y-4"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                  Reset password
                </p>
                <Input
                  label="New password"
                  type="password"
                  {...resetForm.register("password")}
                  error={resetForm.formState.errors.password?.message}
                />
                <Button type="submit" className="w-full" disabled={resetPasswordMutation.isPending}>
                  {resetPasswordMutation.isPending ? "Resetting..." : "Reset password"}
                </Button>
              </form>

              <div className="border-t border-border/70 pt-4">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-danger">
                  Danger zone
                </p>
                <p className="mt-2 text-sm text-muted">
                  Deactivated employees can no longer sign in. Their history remains available to admins.
                </p>
                <Button
                  variant="danger"
                  className="mt-4 w-full"
                  disabled={
                    deactivateMutation.isPending || selectedEmployee.status === "deactivated"
                  }
                  onClick={() => deactivateMutation.mutate()}
                >
                  {selectedEmployee.status === "deactivated"
                    ? "Employee already deactivated"
                    : deactivateMutation.isPending
                      ? "Deactivating..."
                      : "Deactivate employee"}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">
            Select an employee from the directory to edit details, reset a password, or deactivate access.
          </p>
        )}
      </Card>
    </div>
  );
};
