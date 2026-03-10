import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BellRing,
  ChartColumn,
  CircleAlert,
  MoonStar,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDateTime, formatShortDate, riskTone } from "../../lib/utils";
import { useAuth } from "../auth/auth-context";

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

export const EmployeeDashboardPage = () => {
  const { session } = useAuth();
  const overviewQuery = useQuery({
    queryKey: ["employee-dashboard"],
    queryFn: api.employeeDashboard
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[1.12fr,0.88fr]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load your Thrive HQ dashboard.</p>
        <p className="mt-2 text-sm text-muted">
          Refresh the page after confirming the backend server is running and your session is still valid.
        </p>
      </Card>
    );
  }

  const { charts, latestEntry, recentEntries, recommendations, reminder, stats } = overviewQuery.data;

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden bg-gradient-to-br from-brand/12 via-panel to-accent/10">
        <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(13,148,136,0.16),transparent_60%)] lg:block" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              Personal workspace
            </p>
            <h1 className="mt-3 text-4xl">
              Welcome back, {session?.user.fullName?.split(" ")[0] ?? "there"}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
              Track how work feels over time, review your latest result, and keep your wellbeing signals
              current with short structured check-ins.
            </p>
          </div>

          <div className="rounded-3xl border border-border/70 bg-panel/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">
              Check-in reminder
            </p>
            <p className="mt-2 text-sm leading-7 text-text">{reminder.message}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total check-ins"
          value={stats.totalCheckIns}
          hint="Your recorded wellbeing updates"
        />
        <SummaryCard
          label="Average wellbeing"
          value={stats.averageWellbeingScore}
          hint="Average of recent Thrive HQ scores"
        />
        <SummaryCard
          label="Latest risk"
          value={stats.latestBurnoutRisk}
          hint="Current burnout classification"
        />
        <SummaryCard
          label="Latest update"
          value={latestEntry ? formatShortDate(latestEntry.createdAt) : "No data"}
          hint="Most recent check-in"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.12fr,0.88fr]">
        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Latest check-in
              </p>
              <h2 className="mt-2 text-2xl">Current wellbeing snapshot</h2>
            </div>
            {latestEntry ? (
              <Badge className={riskTone(latestEntry.burnoutRisk)}>{latestEntry.burnoutRisk}</Badge>
            ) : null}
          </div>

          {latestEntry ? (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  { label: "Wellbeing score", value: latestEntry.wellbeingScore },
                  { label: "Stress level", value: latestEntry.stressLevel },
                  { label: "Mood level", value: latestEntry.moodLevel },
                  { label: "Workload", value: latestEntry.workloadLevel },
                  { label: "Sleep", value: `${latestEntry.sleepHours} hrs` },
                  { label: "Job satisfaction", value: latestEntry.jobSatisfaction }
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                    <p className="text-sm text-muted">{item.label}</p>
                    <p className="mt-2 text-2xl font-semibold">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-3xl bg-panelAlt p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-brand">
                  <Sparkles className="h-4 w-4" />
                  Recommendation
                </p>
                <p className="mt-3 text-sm leading-7 text-muted">{latestEntry.recommendation}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-border/70 p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-text">
                    <MoonStar className="h-4 w-4 text-brand" />
                    Balance signals
                  </p>
                  <div className="mt-4 space-y-3 text-sm text-muted">
                    <div className="flex items-center justify-between">
                      <span>Work-life balance</span>
                      <span className="font-semibold text-text">{latestEntry.workLifeBalanceRating}/5</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Support requested</span>
                      <span className="font-semibold text-text">
                        {latestEntry.supportNeeded ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Submitted</span>
                      <span className="font-semibold text-text">
                        {formatDateTime(latestEntry.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-border/70 p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-text">
                    <ChartColumn className="h-4 w-4 text-brand" />
                    Experimental signal
                  </p>
                  <p className="mt-3 text-sm text-muted">
                    Emotion analysis is optional and experimental. It is never the main source of
                    insight in Thrive HQ.
                  </p>
                  <p className="mt-3 text-sm text-muted">
                    Status:{" "}
                    <span className="font-semibold capitalize text-text">
                      {latestEntry.experimentalSignalStatus ?? "not requested"}
                    </span>
                  </p>
                  {latestEntry.experimentalEmotionSummary?.dominantEmotion ? (
                    <p className="mt-2 text-sm text-muted">
                      Dominant emotion:{" "}
                      <span className="font-semibold capitalize text-text">
                        {latestEntry.experimentalEmotionSummary.dominantEmotion}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-border/70 p-6 text-sm text-muted">
              No check-ins yet. Submit your first entry to establish a baseline for your personal trend.
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Personal analytics
                </p>
                <h2 className="mt-2 text-xl">Recent trend</h2>
              </div>
              <ChartColumn className="h-5 w-5 text-brand" />
            </div>

            <div className="grid h-56 grid-cols-10 items-end gap-2">
              {charts.wellbeingSeries.length ? (
                charts.wellbeingSeries.map((point) => (
                  <div key={point.date} className="flex h-full flex-col justify-end">
                    <div
                      className="rounded-t-2xl bg-gradient-to-t from-brand to-accent"
                      style={{ height: `${Math.max(point.value, 8)}%` }}
                    />
                    <p className="mt-2 text-center text-[11px] text-muted">
                      {formatShortDate(point.date)}
                    </p>
                  </div>
                ))
              ) : (
                <div className="col-span-10 rounded-2xl bg-panelAlt px-4 py-5 text-sm text-muted">
                  Trend data appears after your first check-in.
                </div>
              )}
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-brand" />
              <p className="text-sm font-semibold">Suggested next steps</p>
            </div>
            {recommendations.length ? (
              <div className="space-y-3">
                {recommendations.map((recommendation) => (
                  <div key={recommendation.title} className="rounded-2xl border border-border/70 p-4">
                    <p className="font-semibold">{recommendation.title}</p>
                    <p className="mt-2 text-sm leading-7 text-muted">{recommendation.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Recommendations will appear after your first check-in.</p>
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
              {recentEntries.slice(0, 3).map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-border/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold">{formatDateTime(entry.createdAt)}</p>
                    <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{entry.recommendation}</p>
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
