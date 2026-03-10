import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CalendarRange } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { CheckInEntryDetails } from "../../components/ui/CheckInEntryDetails";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import type { CheckInEntry } from "../../lib/types";
import { formatDateTime, riskTone } from "../../lib/utils";

export const HistoryPage = () => {
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<CheckInEntry | null>(null);
  const pageSize = 8;
  const historyQuery = useQuery({
    queryKey: ["employee-history", page, pageSize],
    queryFn: () => api.history({ page, pageSize }),
    placeholderData: keepPreviousData
  });

  if (historyQuery.isLoading && !historyQuery.data) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-64" />
        ))}
      </div>
    );
  }

  if (historyQuery.isError || !historyQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load your history.</p>
      </Card>
    );
  }

  if (!historyQuery.data.entries.length) {
    return (
      <Card>
        <p className="text-lg font-semibold">No check-ins yet</p>
        <p className="mt-2 text-sm text-muted">
          Your saved check-ins will appear here once you submit your first wellbeing entry.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {historyQuery.data.entries.map((entry) => (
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

        <PaginationControls
          page={historyQuery.data.pagination.page}
          totalPages={historyQuery.data.pagination.totalPages}
          total={historyQuery.data.pagination.total}
          isFetching={historyQuery.isFetching}
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() =>
            setPage((current) =>
              historyQuery.data?.pagination.hasNextPage ? current + 1 : current
            )
          }
        />
      </div>

      <CheckInEntryDetails
        entry={selectedEntry}
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry ? `Check-in from ${formatDateTime(selectedEntry.createdAt)}` : "Check-in details"}
      />
    </>
  );
};
