import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ChartColumn,
  Search,
  ShieldAlert,
  UsersRound
} from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { TrendBarChart } from "../../components/ui/TrendBarChart";
import { api } from "../../lib/api";
import {
  cn,
  formatDateTime,
  formatShortDate,
  notificationTone,
  riskTone
} from "../../lib/utils";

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
  const [search, setSearch] = useState("");
  const [stressTrendOpen, setStressTrendOpen] = useState(false);
  const [recentCheckInsOpen, setRecentCheckInsOpen] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: api.adminOverview
  });
  const searchQuery = useQuery({
    queryKey: ["admin-employee-search", deferredSearch],
    queryFn: () =>
      api.adminEmployees({
        page: 1,
        pageSize: 6,
        search: deferredSearch || undefined
      })
  });

  if (overviewQuery.isLoading || searchQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.08fr,0.92fr]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || searchQuery.isError || !overviewQuery.data || !searchQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load the admin workspace.</p>
      </Card>
    );
  }

  const { alerts, charts, highRiskEmployees, recentCheckIns, summary } = overviewQuery.data;
  const burnoutDistributionEntries = Object.entries(charts.burnoutRiskDistribution);
  const moodDistributionEntries = Object.entries(charts.moodDistribution);
  const stressTrendPreview = charts.stressTrend.slice(-7);
  const recentCheckInsPreview = recentCheckIns.slice(0, 5);
  const latestTrendPoint = charts.stressTrend[charts.stressTrend.length - 1];
  const totalStress = charts.stressTrend.reduce((sum, point) => sum + point.averageStress, 0);
  const totalWellbeing = charts.stressTrend.reduce((sum, point) => sum + point.averageWellbeing, 0);
  const totalSubmissions = charts.stressTrend.reduce((sum, point) => sum + point.submissions, 0);
  const averageStress = charts.stressTrend.length
    ? Math.round((totalStress / charts.stressTrend.length) * 10) / 10
    : 0;
  const averageWellbeing = charts.stressTrend.length
    ? Math.round((totalWellbeing / charts.stressTrend.length) * 10) / 10
    : 0;

  return (
    <>
      <div className="space-y-6">
        <Card className="relative overflow-hidden bg-gradient-to-br from-brand/12 via-panel to-accent/10">
        <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.16),transparent_60%)] lg:block" />
        <div className="relative flex min-w-0 flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              Company intelligence
            </p>
            <h1 className="mt-3 text-4xl">Monitor wellbeing trends across your company</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
              Review recent check-ins, identify high-risk employees, search the company directory, and
              move directly into employee management actions.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/app/admin/employees"
              className="inline-flex items-center justify-center rounded-2xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brandStrong"
            >
              Manage employees
            </Link>
            <Link
              to="/app/admin/audit"
              className="inline-flex items-center justify-center rounded-2xl border border-border px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-panelAlt"
            >
              View audit trail
            </Link>
          </div>
        </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Employees"
            value={summary.totalEmployees}
            hint="Active employees in this company"
          />
          <SummaryCard
            label="Check-ins"
            value={summary.totalCheckIns}
            hint="Recorded submissions across the company"
          />
          <SummaryCard
            label="Average wellbeing"
            value={summary.averageWellbeingScore}
            hint="Latest per-employee average"
          />
          <SummaryCard
            label="High risk employees"
            value={summary.highRiskEmployees}
            hint="Employees currently needing follow-up"
          />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.08fr,0.92fr]">
          <Card className="space-y-5">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <ChartColumn className="h-5 w-5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                    Stress trend
                  </p>
                  <h2 className="mt-2 text-2xl">7-day signal summary</h2>
                </div>
              </div>
              <Button variant="secondary" onClick={() => setStressTrendOpen(true)}>
                View More
              </Button>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.15fr,0.85fr]">
              <TrendBarChart
                data={stressTrendPreview.map((point) => ({
                  id: point.date,
                  label: formatShortDate(point.date),
                  value: point.averageWellbeing
                }))}
                heightClassName="h-64 sm:h-72"
                hideAlternateLabelsOnMobile
                emptyState="Trend data appears after employee check-ins are recorded."
              />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                  <p className="text-sm text-muted">Latest day</p>
                  <p className="mt-2 text-xl font-semibold">
                    {latestTrendPoint ? formatShortDate(latestTrendPoint.date) : "No data"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {latestTrendPoint
                      ? `${latestTrendPoint.submissions} submissions recorded`
                      : "Waiting for new check-ins"}
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                  <p className="text-sm text-muted">Average stress</p>
                  <p className="mt-2 text-xl font-semibold">{averageStress}</p>
                  <p className="mt-1 text-sm text-muted">Across the full 14-day window</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                  <p className="text-sm text-muted">Average wellbeing</p>
                  <p className="mt-2 text-xl font-semibold">{averageWellbeing}</p>
                  <p className="mt-1 text-sm text-muted">Company average across submitted check-ins</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                  <p className="text-sm text-muted">Submissions</p>
                  <p className="mt-2 text-xl font-semibold">{totalSubmissions}</p>
                  <p className="mt-1 text-sm text-muted">Captured within the 14-day trend view</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {charts.stressTrend.slice(-3).map((point) => (
                <div key={point.date} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                  <p className="text-sm text-muted">{formatShortDate(point.date)}</p>
                  <p className="mt-2 text-xl font-semibold">Stress {point.averageStress}</p>
                  <p className="mt-1 text-sm text-muted">
                    Wellbeing {point.averageWellbeing} | {point.submissions} submissions
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex min-w-0 items-center gap-3">
              <UsersRound className="h-5 w-5 shrink-0 text-brand" />
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Burnout distribution
                </p>
                <h2 className="mt-2 text-xl">Current company mix</h2>
              </div>
            </div>
            <div className="space-y-3">
              {burnoutDistributionEntries.map(([level, count]) => (
                <div key={level}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="capitalize text-muted">{level}</span>
                    <span className="font-semibold text-text">{count}</span>
                  </div>
                  <div className="h-3 rounded-full bg-panelAlt">
                    <div
                      className={cn(
                        "h-3 rounded-full",
                        level === "critical"
                          ? "bg-danger"
                          : level === "high"
                            ? "bg-warning"
                            : level === "moderate"
                              ? "bg-accent"
                              : "bg-success"
                      )}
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
              <div className="flex min-w-0 items-center gap-3">
                <Building2 className="h-5 w-5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                    Mood distribution
                  </p>
                  <h2 className="mt-2 text-xl">Recent check-in sentiment</h2>
                </div>
              </div>
              <div className="space-y-3">
                {moodDistributionEntries.map(([label, count]) => (
                  <div key={label} className="rounded-2xl border border-border/70 bg-panelAlt/80 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-muted">Mood {label}</span>
                      <span className="text-sm font-semibold text-text">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[0.98fr,1.02fr]">
          <Card className="space-y-4">
            <div className="flex min-w-0 items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Employee search
                </p>
                <h2 className="mt-2 text-2xl">Find someone quickly</h2>
              </div>
              <Search className="h-5 w-5 shrink-0 text-brand" />
            </div>

            <Input
              placeholder="Search by employee name, email, or department"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <div className="space-y-3">
              {searchQuery.data.employees.map((employee) => (
                <div key={employee.id} className="rounded-2xl border border-border/70 p-4">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-semibold">{employee.fullName}</p>
                      <p className="break-all text-sm text-muted">{employee.email}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={riskTone(employee.latestBurnoutRisk)}>
                        {employee.latestBurnoutRisk}
                      </Badge>
                      <span className="rounded-full bg-panelAlt px-3 py-1 text-center text-xs font-semibold text-text">
                        {employee.department ?? "No department"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
                    <span>Check-ins: {employee.totalCheckIns}</span>
                    <span>Latest wellbeing: {employee.latestWellbeingScore ?? "No data"}</span>
                    <Link to={`/app/admin/employees/${employee.id}`} className="font-semibold text-brand">
                      View profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex min-w-0 items-center gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 text-warning" />
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Alerts
                </p>
                <h2 className="mt-2 text-xl">Admin notifications</h2>
              </div>
            </div>
            <div className="space-y-3">
              {alerts.length ? (
                alerts.map((alert) => (
                  <div key={alert.id} className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
                        notificationTone(alert.type)
                      )}
                    >
                      {alert.type.replace(/_/g, " ")}
                    </span>
                    <p className="mt-3 text-preview-3 break-words text-sm text-text">{alert.message}</p>
                    <p className="mt-2 text-xs text-muted">{formatDateTime(alert.createdAt)}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted">No admin alerts yet.</p>
              )}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex min-w-0 items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-brand" />
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  High-risk employees
                </p>
                <h2 className="mt-2 text-xl">Prioritize follow-up</h2>
              </div>
            </div>
            <div className="space-y-3">
              {highRiskEmployees.length ? (
                highRiskEmployees.map((employee) => (
                  <Link
                    key={employee.id}
                    to={`/app/admin/employees/${employee.id}`}
                    className="block rounded-2xl border border-border/70 p-4 transition hover:bg-panelAlt/70"
                  >
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-semibold">{employee.fullName}</p>
                        <p className="break-all text-sm text-muted">{employee.email}</p>
                      </div>
                      <Badge className={riskTone(employee.burnoutRisk)}>{employee.burnoutRisk}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
                      <span>{employee.department ?? "No department"}</span>
                      <span>Wellbeing {employee.wellbeingScore}</span>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted">
                  No employees currently meet the high-risk threshold.
                </p>
              )}
            </div>
          </Card>
        </div>
        </div>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Recent check-ins
              </p>
              <h2 className="mt-2 text-2xl">Latest company activity</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => setRecentCheckInsOpen(true)}>
                View More
              </Button>
              <Link
                to="/app/admin/employees"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand"
              >
                Open employee management
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {recentCheckInsPreview.map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{entry.fullName}</p>
                    <p className="text-sm text-muted">{entry.department ?? "No department"}</p>
                  </div>
                  <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted">
                  <span>Wellbeing {entry.wellbeingScore}</span>
                  <span>{formatDateTime(entry.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden max-w-full overflow-x-auto md:block">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 text-muted">
                  <th className="pb-3 pr-4 font-medium">Employee</th>
                  <th className="pb-3 pr-4 font-medium">Department</th>
                  <th className="pb-3 pr-4 font-medium">Wellbeing</th>
                  <th className="pb-3 pr-4 font-medium">Risk</th>
                  <th className="pb-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {recentCheckInsPreview.map((entry) => (
                  <tr key={entry.id} className="border-b border-border/50">
                    <td className="py-4 pr-4">
                      <div className="min-w-0">
                        <p className="break-words font-semibold">{entry.fullName}</p>
                      </div>
                    </td>
                    <td className="py-4 pr-4 text-muted">
                      <span className="break-words">{entry.department ?? "No department"}</span>
                    </td>
                    <td className="py-4 pr-4">{entry.wellbeingScore}</td>
                    <td className="py-4 pr-4">
                      <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
                    </td>
                    <td className="py-4">{formatDateTime(entry.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Modal
        open={stressTrendOpen}
        onClose={() => setStressTrendOpen(false)}
        size="xl"
        title="Stress trend detail"
        description="Full 14-day company view with horizontal date labels and summary context."
      >
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Average stress" value={averageStress} hint="Across the 14-day window" />
            <SummaryCard
              label="Average wellbeing"
              value={averageWellbeing}
              hint="Average based on submitted company check-ins"
            />
            <SummaryCard label="Submissions" value={totalSubmissions} hint="Entries captured in the trend" />
            <SummaryCard
              label="Latest point"
              value={latestTrendPoint ? formatShortDate(latestTrendPoint.date) : "No data"}
              hint="Most recent available day"
            />
          </div>

          <TrendBarChart
            data={charts.stressTrend.map((point) => ({
              id: point.date,
              label: formatShortDate(point.date),
              value: point.averageWellbeing
            }))}
            heightClassName="h-72 sm:h-80"
            hideAlternateLabelsOnMobile
          />

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {charts.stressTrend.map((point) => (
              <div key={point.date} className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4">
                <p className="text-sm text-muted">{formatShortDate(point.date)}</p>
                <p className="mt-2 text-lg font-semibold">Stress {point.averageStress}</p>
                <p className="mt-1 text-sm text-muted">Wellbeing {point.averageWellbeing}</p>
                <p className="mt-1 text-sm text-muted">{point.submissions} submissions</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        open={recentCheckInsOpen}
        onClose={() => setRecentCheckInsOpen(false)}
        size="xl"
        title="Recent company check-ins"
        description="Full recent activity preview for the current admin overview dataset."
      >
        <div className="space-y-3 md:hidden">
          {recentCheckIns.map((entry) => (
            <div key={entry.id} className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{entry.fullName}</p>
                  <p className="text-sm text-muted">{entry.department ?? "No department"}</p>
                </div>
                <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted">
                <span>Wellbeing {entry.wellbeingScore}</span>
                <span>{formatDateTime(entry.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead>
              <tr className="border-b border-border/70 text-muted">
                <th className="pb-3 pr-4 font-medium">Employee</th>
                <th className="pb-3 pr-4 font-medium">Department</th>
                <th className="pb-3 pr-4 font-medium">Wellbeing</th>
                <th className="pb-3 pr-4 font-medium">Risk</th>
                <th className="pb-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {recentCheckIns.map((entry) => (
                <tr key={entry.id} className="border-b border-border/50">
                  <td className="py-4 pr-4">
                    <p className="break-words font-semibold">{entry.fullName}</p>
                  </td>
                  <td className="py-4 pr-4 text-muted">{entry.department ?? "No department"}</td>
                  <td className="py-4 pr-4">{entry.wellbeingScore}</td>
                  <td className="py-4 pr-4">
                    <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
                  </td>
                  <td className="py-4">{formatDateTime(entry.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
};
