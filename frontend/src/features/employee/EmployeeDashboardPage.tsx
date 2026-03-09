import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Brain, CircleAlert, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDateTime, riskTone } from "../../lib/utils";

const Metric = ({
  label,
  value,
  tone
}: {
  label: string;
  value: string | number;
  tone?: string;
}) => (
  <Card className="space-y-2">
    <p className="text-sm text-muted">{label}</p>
    <p className={`text-3xl font-semibold ${tone ?? ""}`}>{value}</p>
  </Card>
);

export const EmployeeDashboardPage = () => {
  const overviewQuery = useQuery({
    queryKey: ["employee-overview"],
    queryFn: api.employeeOverview
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.2fr,0.8fr]">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load your wellbeing overview.</p>
        <p className="mt-2 text-sm text-muted">
          Check your backend server and sign-in state, then refresh the page.
        </p>
      </Card>
    );
  }

  const { latestEntry, recentEntries, recommendations, stats } = overviewQuery.data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric label="Total check-ins" value={stats.totalCheckIns} />
        <Metric label="Average risk score" value={stats.averageRiskScore} />
        <Metric label="Current trend" value={stats.latestTrend} tone="capitalize text-brand" />
        <Metric
          label="Latest risk level"
          value={stats.latestRiskLevel}
          tone="capitalize text-warning"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr,0.85fr]">
        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Latest insight
              </p>
              <h2 className="mt-2 text-2xl">Current wellbeing snapshot</h2>
            </div>
            {latestEntry ? (
              <Badge className={riskTone(latestEntry.riskLevel)}>{latestEntry.riskLevel}</Badge>
            ) : null}
          </div>

          {latestEntry ? (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  { label: "Mood", value: latestEntry.moodScore },
                  { label: "Stress", value: latestEntry.stressScore },
                  { label: "Sleep", value: `${latestEntry.sleepHours} hrs` }
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                    <p className="text-sm text-muted">{item.label}</p>
                    <p className="mt-2 text-2xl font-semibold">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-panelAlt p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                  <Brain className="h-4 w-4" />
                  AI summary
                </p>
                <p className="mt-3 text-sm leading-7 text-muted">{latestEntry.aiSummary}</p>
              </div>

              {latestEntry.emotionSummary?.status === "success" ? (
                <div className="rounded-3xl border border-border/70 p-5">
                  <p className="text-sm font-semibold text-text">DeepFace aggregation</p>
                  <p className="mt-2 text-sm text-muted">
                    Dominant emotion:{" "}
                    <span className="font-semibold capitalize text-text">
                      {latestEntry.emotionSummary.dominantEmotion}
                    </span>
                    {" · "}
                    {latestEntry.emotionSummary.analyzedFrames} analyzed frames
                  </p>
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-border/70 p-5 text-sm text-muted">
                  DeepFace results were skipped or unavailable for the latest check-in.
                </div>
              )}

              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                Last updated {formatDateTime(latestEntry.createdAt)}
              </p>
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-border/70 p-6 text-sm text-muted">
              No check-ins yet. Submit your first wellbeing entry to start scoring and recommendations.
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Recommended next steps
                </p>
                <h2 className="mt-2 text-xl">Priority actions</h2>
              </div>
              <Sparkles className="h-5 w-5 text-brand" />
            </div>

            {recommendations.length ? (
              <div className="space-y-3">
                {recommendations.map((recommendation) => (
                  <div
                    key={recommendation.id}
                    className="rounded-2xl border border-border/70 bg-panelAlt p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold">{recommendation.title}</p>
                      <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                        {recommendation.category}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted">{recommendation.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No active recommendations yet.</p>
            )}

            <Link
              to="/app/employee/check-in"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand"
            >
              Submit a new check-in
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <CircleAlert className="h-4 w-4 text-accent" />
              <p className="text-sm font-semibold">Recent history</p>
            </div>
            <div className="space-y-3">
              {recentEntries.slice(0, 4).map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-border/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{formatDateTime(entry.createdAt)}</p>
                    <Badge className={riskTone(entry.riskLevel)}>{entry.riskLevel}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{entry.aiSummary}</p>
                </div>
              ))}
            </div>
            <Link to="/app/employee/history" className="text-sm font-semibold text-brand">
              View full history
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
};
