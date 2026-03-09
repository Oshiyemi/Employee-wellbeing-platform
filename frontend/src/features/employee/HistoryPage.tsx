import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Brain, CalendarRange, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDateTime, riskTone } from "../../lib/utils";

export const HistoryPage = () => {
  const [page, setPage] = useState(1);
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
          <Skeleton key={index} className="h-52" />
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
          Your saved wellbeing entries will appear here after your first submission.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {historyQuery.data.entries.map((entry) => (
        <Card key={entry.id} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                <CalendarRange className="h-4 w-4" />
                {formatDateTime(entry.createdAt)}
              </p>
              <h2 className="mt-2 text-2xl">Risk score {entry.riskScore}</h2>
            </div>
            <Badge className={riskTone(entry.riskLevel)}>{entry.riskLevel}</Badge>
          </div>

          <div className="grid gap-3 md:grid-cols-5">
            {[
              { label: "Mood", value: entry.moodScore },
              { label: "Stress", value: entry.stressScore },
              { label: "Sleep", value: `${entry.sleepHours} hrs` },
              { label: "Energy", value: entry.energyScore },
              { label: "Workload", value: entry.workloadScore }
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-muted">{item.label}</p>
                <p className="mt-2 text-xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
            <div className="rounded-3xl bg-panelAlt p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                <Brain className="h-4 w-4" />
                AI summary
              </p>
              <p className="mt-3 text-sm leading-7 text-muted">{entry.aiSummary}</p>

              {entry.notes ? (
                <div className="mt-5 border-t border-border/70 pt-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-text">
                    <MessageSquareText className="h-4 w-4" />
                    Journal note
                  </p>
                  <p className="mt-2 text-sm leading-7 text-muted">{entry.notes}</p>
                </div>
              ) : null}
            </div>

            <div className="space-y-3">
              <div className="rounded-3xl border border-border/70 p-5">
                <p className="text-sm font-semibold text-text">Emotion analysis</p>
                <p className="mt-2 text-sm text-muted">
                  Status: <span className="font-semibold capitalize text-text">{entry.deepfaceStatus}</span>
                </p>
                {entry.emotionSummary?.dominantEmotion ? (
                  <p className="mt-2 text-sm text-muted">
                    Dominant emotion:{" "}
                    <span className="font-semibold capitalize text-text">
                      {entry.emotionSummary.dominantEmotion}
                    </span>
                  </p>
                ) : null}
              </div>

              <div className="rounded-3xl border border-border/70 p-5">
                <p className="text-sm font-semibold text-text">Recommendations</p>
                <div className="mt-3 space-y-3">
                  {entry.recommendations.map((recommendation) => (
                    <div key={recommendation.id} className="rounded-2xl bg-panelAlt p-4">
                      <p className="font-semibold">{recommendation.title}</p>
                      <p className="mt-2 text-sm text-muted">{recommendation.description}</p>
                    </div>
                  ))}
                </div>
              </div>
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
  );
};
