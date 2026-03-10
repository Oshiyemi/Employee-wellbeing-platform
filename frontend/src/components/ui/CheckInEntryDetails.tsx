import { Activity, CalendarRange, MessageSquareText, Sparkles } from "lucide-react";
import type { CheckInEntry } from "../../lib/types";
import { formatDateTime, riskTone } from "../../lib/utils";
import { Badge } from "./Badge";
import { Modal } from "./Modal";

type CheckInEntryDetailsProps = {
  entry: CheckInEntry | null;
  open: boolean;
  onClose: () => void;
  title: string;
};

const detailItems = (entry: CheckInEntry) => [
  { label: "Wellbeing score", value: entry.wellbeingScore },
  { label: "Stress level", value: entry.stressLevel },
  { label: "Mood level", value: entry.moodLevel },
  { label: "Workload", value: entry.workloadLevel },
  { label: "Sleep", value: `${entry.sleepHours} hrs` },
  { label: "Balance", value: `${entry.workLifeBalanceRating}/5` },
  { label: "Satisfaction", value: entry.jobSatisfaction },
  { label: "Support requested", value: entry.supportNeeded ? "Yes" : "No" }
];

export const CheckInEntryDetails = ({
  entry,
  open,
  onClose,
  title
}: CheckInEntryDetailsProps) => {
  if (!entry) {
    return null;
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      description="Full wellbeing context for this submission, including notes and the optional experimental signal."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-border/70 bg-panelAlt/70 p-5">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand">
              <CalendarRange className="h-4 w-4" />
              {formatDateTime(entry.createdAt)}
            </p>
            <h3 className="mt-3 text-3xl">Wellbeing score {entry.wellbeingScore}</h3>
          </div>
          <Badge className={riskTone(entry.burnoutRisk)}>{entry.burnoutRisk}</Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {detailItems(entry).map((item) => (
            <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-muted">{item.label}</p>
              <p className="mt-2 text-xl font-semibold">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.08fr,0.92fr]">
          <div className="rounded-3xl bg-panelAlt p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand">
              <Sparkles className="h-4 w-4" />
              Recommendation
            </p>
            <p className="mt-3 text-sm leading-7 text-muted">{entry.recommendation}</p>

            {entry.notes ? (
              <div className="mt-5 border-t border-border/70 pt-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-text">
                  <MessageSquareText className="h-4 w-4" />
                  Notes
                </p>
                <p className="mt-2 text-sm leading-7 text-muted">{entry.notes}</p>
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl border border-border/70 p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-text">
                <Activity className="h-4 w-4 text-brand" />
                Experimental signal
              </p>
              <p className="mt-3 text-sm text-muted">
                Status:{" "}
                <span className="font-semibold capitalize text-text">
                  {entry.experimentalSignalStatus ?? "not requested"}
                </span>
              </p>
              {entry.experimentalEmotionSummary?.dominantEmotion ? (
                <p className="mt-2 text-sm text-muted">
                  Dominant emotion:{" "}
                  <span className="font-semibold capitalize text-text">
                    {entry.experimentalEmotionSummary.dominantEmotion}
                  </span>
                </p>
              ) : null}
              {entry.experimentalEmotionSummary?.warnings?.length ? (
                <p className="mt-3 text-sm leading-7 text-muted">
                  {entry.experimentalEmotionSummary.warnings.join(" ")}
                </p>
              ) : null}
            </div>

            <div className="rounded-3xl border border-border/70 p-5">
              <p className="text-sm font-semibold text-text">Media</p>
              <p className="mt-2 text-sm text-muted">
                {entry.experimentalMediaType ? entry.experimentalMediaType : "No media attached"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
