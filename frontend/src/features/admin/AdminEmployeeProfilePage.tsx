import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarRange } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { CheckInEntryDetails } from "../../components/ui/CheckInEntryDetails";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import type { CheckInEntry } from "../../lib/types";
import { formatDateTime, riskTone } from "../../lib/utils";

export const AdminEmployeeProfilePage = () => {
  const params = useParams();
  const employeeId = params.employeeId;
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<CheckInEntry | null>(null);
  const pageSize = 8;
  const profileQuery = useQuery({
    queryKey: ["admin-employee-profile", employeeId, page, pageSize],
    queryFn: () => {
      if (!employeeId) {
        throw new Error("Employee id is required");
      }

      return api.adminEmployeeProfile(employeeId, { page, pageSize });
    },
    placeholderData: keepPreviousData
  });

  if (profileQuery.isLoading && !profileQuery.data) {
    return <Skeleton className="h-[32rem]" />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load employee profile.</p>
      </Card>
    );
  }

  const { employee, history } = profileQuery.data;
  const latestEntry = history.entries[0] ?? null;

  return (
    <>
      <div className="space-y-6">
        <Link to="/app/admin/employees" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
          <ArrowLeft className="h-4 w-4" />
          Back to employee management
        </Link>

        <Card className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Employee profile
              </p>
              <h1 className="mt-3 text-4xl">{employee.fullName}</h1>
              <p className="mt-2 break-all text-sm text-muted">{employee.email}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{employee.status}</Badge>
              {latestEntry ? (
                <Badge className={riskTone(latestEntry.burnoutRisk)}>{latestEntry.burnoutRisk}</Badge>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
              <p className="text-sm text-muted">Department</p>
              <p className="mt-2 text-xl font-semibold">{employee.department ?? "Not assigned"}</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
              <p className="text-sm text-muted">Total check-ins</p>
              <p className="mt-2 text-xl font-semibold">{history.pagination.total}</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
              <p className="text-sm text-muted">Latest wellbeing</p>
              <p className="mt-2 text-xl font-semibold">{latestEntry?.wellbeingScore ?? "No data"}</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
              <p className="text-sm text-muted">Created</p>
              <p className="mt-2 text-xl font-semibold">{formatDateTime(employee.createdAt)}</p>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          {history.entries.map((entry) => (
            <Card key={entry.id} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                    <CalendarRange className="h-4 w-4" />
                    {formatDateTime(entry.createdAt)}
                  </p>
                  <h2 className="mt-2 text-2xl">Wellbeing score {entry.wellbeingScore}</h2>
                </div>
                <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Stress", value: entry.stressLevel },
                  { label: "Mood", value: entry.moodLevel },
                  { label: "Sleep", value: `${entry.sleepHours} hrs` },
                  { label: "Support", value: entry.supportNeeded ? "Yes" : "No" }
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">{item.label}</p>
                    <p className="mt-2 text-xl font-semibold">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
                <div className="rounded-3xl bg-panelAlt p-5">
                  <p className="text-sm font-semibold text-brand">Recommendation</p>
                  <p className="mt-3 text-preview-3 text-sm leading-7 text-muted">
                    {entry.recommendation}
                  </p>
                  {entry.notes ? (
                    <p className="mt-4 text-preview-2 text-sm leading-7 text-muted">
                      Notes: {entry.notes}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-3 rounded-3xl border border-border/70 p-5">
                  <div>
                    <p className="text-sm font-semibold text-text">Experimental signal</p>
                    <p className="mt-2 text-sm text-muted">
                      Status:{" "}
                      <span className="font-semibold capitalize text-text">
                        {entry.experimentalSignalStatus ?? "not requested"}
                      </span>
                    </p>
                    <p className="mt-2 text-sm text-muted">
                      Media: {entry.experimentalMediaType ? entry.experimentalMediaType : "No media attached"}
                    </p>
                  </div>
                  <Button variant="secondary" className="mt-auto w-full" onClick={() => setSelectedEntry(entry)}>
                    View More
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <PaginationControls
          page={history.pagination.page}
          totalPages={history.pagination.totalPages}
          total={history.pagination.total}
          isFetching={profileQuery.isFetching}
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() => setPage((current) => (history.pagination.hasNextPage ? current + 1 : current))}
        />
      </div>

      <CheckInEntryDetails
        entry={selectedEntry}
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={
          selectedEntry
            ? `${employee.fullName} check-in from ${formatDateTime(selectedEntry.createdAt)}`
            : "Employee check-in details"
        }
      />
    </>
  );
};
