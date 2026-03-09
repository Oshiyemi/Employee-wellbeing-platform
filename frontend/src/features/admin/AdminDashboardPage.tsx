import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertTriangle, LineChart, UsersRound } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDateTime, formatShortDate, riskTone } from "../../lib/utils";

const SummaryCard = ({
  label,
  value,
  hint
}: {
  label: string;
  value: string | number;
  hint: string;
}) => (
  <Card className="space-y-2">
    <p className="text-sm text-muted">{label}</p>
    <p className="text-3xl font-semibold">{value}</p>
    <p className="text-sm text-muted">{hint}</p>
  </Card>
);

export const AdminDashboardPage = () => {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: api.adminOverview
  });
  const employeesQuery = useQuery({
    queryKey: ["admin-employees", page, pageSize],
    queryFn: () => api.adminEmployees({ page, pageSize }),
    placeholderData: keepPreviousData
  });

  if (overviewQuery.isLoading || (employeesQuery.isLoading && !employeesQuery.data)) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.1fr,0.9fr]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || employeesQuery.isError || !overviewQuery.data || !employeesQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load admin analytics.</p>
      </Card>
    );
  }

  const { summary, riskDistribution, trend, emotionSignals, highRiskEmployees } = overviewQuery.data;
  const employees = employeesQuery.data.employees;
  const employeePagination = employeesQuery.data.pagination;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Employees" value={summary.totalEmployees} hint="Tracked employees" />
        <SummaryCard label="Submitted today" value={summary.submittedToday} hint="Today's check-ins" />
        <SummaryCard label="Average risk" value={summary.averageRiskScore} hint="Latest employee average" />
        <SummaryCard label="Critical alerts" value={summary.criticalCount} hint="Immediate review recommended" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr,0.85fr]">
        <Card className="space-y-5">
          <div className="flex items-center gap-3">
            <LineChart className="h-5 w-5 text-brand" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                7-day trend
              </p>
              <h2 className="mt-2 text-2xl">Average risk trajectory</h2>
            </div>
          </div>

          <div className="grid h-72 grid-cols-7 items-end gap-3">
            {trend.map((point) => {
              const height = Math.max(10, point.averageRiskScore);
              return (
                <div key={point.date} className="flex h-full flex-col justify-end">
                  <div
                    className="rounded-t-2xl bg-gradient-to-t from-brand to-accent"
                    style={{ height: `${height}%` }}
                  />
                  <p className="mt-3 text-center text-xs text-muted">{formatShortDate(point.date)}</p>
                  <p className="text-center text-xs font-semibold text-text">{point.averageRiskScore}</p>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              <UsersRound className="h-5 w-5 text-brand" />
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Distribution
                </p>
                <h2 className="mt-2 text-xl">Latest risk mix</h2>
              </div>
            </div>
            <div className="space-y-3">
              {Object.entries(riskDistribution).map(([level, count]) => (
                <div key={level}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="capitalize text-muted">{level}</span>
                    <span className="font-semibold text-text">{count}</span>
                  </div>
                  <div className="h-3 rounded-full bg-panelAlt">
                    <div
                      className={`h-3 rounded-full ${
                        level === "critical"
                          ? "bg-danger"
                          : level === "high"
                            ? "bg-warning"
                            : level === "medium"
                              ? "bg-accent"
                              : "bg-success"
                      }`}
                      style={{
                        width: `${summary.totalEmployees ? (count / summary.totalEmployees) * 100 : 0}%`
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Emotion signals
                </p>
                <h2 className="mt-2 text-xl">Dominant patterns</h2>
              </div>
            </div>
            <div className="space-y-3">
              {Object.keys(emotionSignals).length ? (
                Object.entries(emotionSignals).map(([emotion, count]) => (
                  <div
                    key={emotion}
                    className="flex items-center justify-between rounded-2xl bg-panelAlt px-4 py-3"
                  >
                    <span className="capitalize text-text">{emotion}</span>
                    <span className="text-sm font-semibold text-brand">{count}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted">No DeepFace emotion signals recorded yet.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr,1.1fr]">
        <Card className="space-y-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              High-risk employees
            </p>
            <h2 className="mt-2 text-2xl">Prioritise outreach</h2>
          </div>

          <div className="space-y-3">
            {highRiskEmployees.length ? (
              highRiskEmployees.map((employee) => (
                <div key={employee.id} className="rounded-2xl border border-border/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{employee.fullName}</p>
                      <p className="text-sm text-muted">{employee.email}</p>
                    </div>
                    <Badge className={riskTone(employee.riskLevel)}>{employee.riskLevel}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm text-muted">
                    <span>Risk score: {employee.riskScore}</span>
                    <span className="capitalize">{employee.trend}</span>
                  </div>
                  <p className="mt-2 text-xs uppercase tracking-[0.22em] text-muted">
                    Latest check-in {formatDateTime(employee.createdAt)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">No employees are currently above the high-risk threshold.</p>
            )}
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              Employee list
            </p>
            <h2 className="mt-2 text-2xl">Latest status by employee</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 text-muted">
                  <th className="pb-3 pr-4 font-medium">Employee</th>
                  <th className="pb-3 pr-4 font-medium">Latest risk</th>
                  <th className="pb-3 pr-4 font-medium">Average risk</th>
                  <th className="pb-3 pr-4 font-medium">Trend</th>
                  <th className="pb-3 font-medium">Latest check-in</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id} className="border-b border-border/50">
                    <td className="py-4 pr-4">
                      <p className="font-semibold">{employee.fullName}</p>
                      <p className="text-muted">{employee.email}</p>
                    </td>
                    <td className="py-4 pr-4">
                      <Badge className={riskTone(employee.latestRiskLevel)}>{employee.latestRiskLevel}</Badge>
                    </td>
                    <td className="py-4 pr-4">{employee.averageRiskScore}</td>
                    <td className="py-4 pr-4 capitalize text-brand">{employee.trend}</td>
                    <td className="py-4">{formatDateTime(employee.latestCheckInAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationControls
            page={employeePagination.page}
            totalPages={employeePagination.totalPages}
            total={employeePagination.total}
            isFetching={employeesQuery.isFetching}
            onPrevious={() => setPage((current) => Math.max(1, current - 1))}
            onNext={() =>
              setPage((current) => (employeePagination.hasNextPage ? current + 1 : current))
            }
          />
        </Card>
      </div>
    </div>
  );
};
