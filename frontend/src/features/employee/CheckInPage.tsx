import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, FileVideo, Sparkles, UploadCloud } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";
import { api } from "../../lib/api";
import { getRequestErrorMessage } from "../../lib/request-errors";
import { cn } from "../../lib/utils";

const checkInSchema = z.object({
  stressLevel: z.coerce.number().min(1).max(5),
  moodLevel: z.coerce.number().min(1).max(5),
  workloadLevel: z.coerce.number().min(1).max(5),
  sleepHours: z.coerce.number().min(0).max(14),
  workLifeBalanceRating: z.coerce.number().min(1).max(5),
  jobSatisfaction: z.coerce.number().min(1).max(5),
  supportNeeded: z.enum(["yes", "no"]),
  notes: z.string().max(1200).optional()
});

type CheckInValues = z.infer<typeof checkInSchema>;

const scaleOptions = [1, 2, 3, 4, 5];

const ScaleField = ({
  label,
  hint,
  value,
  onChange
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
}) => (
  <div className="space-y-3">
    <div>
      <p className="text-sm font-semibold text-text">{label}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
    <div className="grid grid-cols-5 gap-2">
      {scaleOptions.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "rounded-2xl border px-3 py-3 text-sm font-semibold transition",
            value === option
              ? "border-brand bg-brand text-white"
              : "border-border bg-panelAlt text-text hover:border-brand/50"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  </div>
);

export const CheckInPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const form = useForm<CheckInValues>({
    resolver: zodResolver(checkInSchema),
    defaultValues: {
      stressLevel: 3,
      moodLevel: 3,
      workloadLevel: 3,
      sleepHours: 7,
      workLifeBalanceRating: 3,
      jobSatisfaction: 3,
      supportNeeded: "no",
      notes: ""
    }
  });

  const mutation = useMutation({
    mutationFn: async (values: CheckInValues) => {
      const payload = new FormData();

      payload.append("stressLevel", String(values.stressLevel));
      payload.append("moodLevel", String(values.moodLevel));
      payload.append("workloadLevel", String(values.workloadLevel));
      payload.append("sleepHours", String(values.sleepHours));
      payload.append("workLifeBalanceRating", String(values.workLifeBalanceRating));
      payload.append("jobSatisfaction", String(values.jobSatisfaction));
      payload.append("supportNeeded", values.supportNeeded);
      payload.append("notes", values.notes ?? "");

      if (file) {
        payload.append("media", file);
      }

      return api.submitCheckIn(payload);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["employee-history"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] })
      ]);
      toast.success("Check-in submitted");
      navigate("/app/employee/history");
    },
    onError: (error) => {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Check-in submission",
          fallback: "Unable to submit check-in."
        })
      );
    }
  });

  const fileKind = useMemo(() => {
    if (!file) {
      return null;
    }

    if (file.type.startsWith("video/")) {
      return {
        label: "Video attached",
        icon: FileVideo
      };
    }

    return {
      label: "Image attached",
      icon: Camera
    };
  }, [file]);

  const submit = form.handleSubmit((values) => mutation.mutate(values));
  const FileIcon = fileKind?.icon;
  const values = form.watch();

  return (
    <div className="grid gap-4 xl:grid-cols-[1.08fr,0.92fr]">
      <Card className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
            Employee check-in
          </p>
          <h1 className="mt-3 text-3xl">How are things feeling today?</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
            Keep this short and honest. Thrive HQ uses structured fields to generate your wellbeing
            score, burnout risk classification, and a practical recommendation.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <ScaleField
              label="Stress level"
              hint="1 = very low, 5 = overwhelming"
              value={values.stressLevel}
              onChange={(value) => form.setValue("stressLevel", value)}
            />
            <ScaleField
              label="Mood level"
              hint="1 = low, 5 = excellent"
              value={values.moodLevel}
              onChange={(value) => form.setValue("moodLevel", value)}
            />
            <ScaleField
              label="Workload level"
              hint="1 = light, 5 = overloaded"
              value={values.workloadLevel}
              onChange={(value) => form.setValue("workloadLevel", value)}
            />
            <ScaleField
              label="Work-life balance"
              hint="1 = poor, 5 = sustainable"
              value={values.workLifeBalanceRating}
              onChange={(value) => form.setValue("workLifeBalanceRating", value)}
            />
            <ScaleField
              label="Job satisfaction"
              hint="1 = very low, 5 = very high"
              value={values.jobSatisfaction}
              onChange={(value) => form.setValue("jobSatisfaction", value)}
            />
            <Input
              label="Sleep hours"
              type="number"
              min={0}
              max={14}
              step="0.5"
              {...form.register("sleepHours")}
              error={form.formState.errors.sleepHours?.message}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-text">Do you need support right now?</p>
            <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
              {[
                { value: "no", label: "No" },
                { value: "yes", label: "Yes" }
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => form.setValue("supportNeeded", option.value as "yes" | "no")}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-sm font-semibold transition",
                    values.supportNeeded === option.value
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-panelAlt text-text hover:border-brand/50"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Optional notes"
            placeholder="Share context about deadlines, workload, support needs, or anything else that would help make sense of today's check-in."
            {...form.register("notes")}
            error={form.formState.errors.notes?.message}
          />

          <div className="rounded-3xl border border-dashed border-border/70 bg-panelAlt/70 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                  Optional experimental signal
                </p>
                <p className="mt-2 text-sm leading-7 text-muted">
                  Upload an image or short video only if you want to attach an experimental emotion
                  analysis signal. It runs asynchronously and is not required.
                </p>
              </div>
              <UploadCloud className="h-5 w-5 text-brand" />
            </div>

            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-border/70 bg-panel px-6 py-8 text-center">
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <p className="text-sm font-semibold text-text">Choose image or video</p>
              <p className="mt-2 text-sm text-muted">Max file size is 25 MB</p>
            </label>

            {fileKind && FileIcon ? (
              <div className="mt-4 flex min-w-0 items-center gap-3 rounded-2xl bg-brand/10 px-4 py-3 text-sm text-brand">
                <FileIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 break-all">
                  {fileKind.label}: {file?.name}
                </span>
              </div>
            ) : null}
          </div>

          <Button type="submit" className="w-full py-3" disabled={mutation.isPending}>
            {mutation.isPending ? "Submitting..." : "Submit check-in"}
          </Button>
        </form>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <p className="text-sm font-semibold">What Thrive HQ calculates</p>
          </div>
          <div className="space-y-3 text-sm text-muted">
            <p>Wellbeing score from 0-100</p>
            <p>Burnout risk classification: low, moderate, high, or critical</p>
            <p>Recommendation tailored to the latest check-in context</p>
            <p>Admin alerts when high-risk or repeated high-stress signals appear</p>
          </div>
        </Card>

        <Card className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
            Live summary
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: "Stress", value: values.stressLevel },
              { label: "Mood", value: values.moodLevel },
              { label: "Workload", value: values.workloadLevel },
              { label: "Sleep", value: `${values.sleepHours} hrs` },
              { label: "Balance", value: values.workLifeBalanceRating },
              { label: "Satisfaction", value: values.jobSatisfaction }
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                <p className="text-sm text-muted">{item.label}</p>
                <p className="mt-2 text-2xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted">
            Support requested:{" "}
            <span className="font-semibold text-text">
              {values.supportNeeded === "yes" ? "Yes" : "No"}
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
};
