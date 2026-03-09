import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, FileVideo, UploadCloud } from "lucide-react";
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

const checkInSchema = z.object({
  moodScore: z.coerce.number().min(1).max(5),
  stressScore: z.coerce.number().min(1).max(5),
  sleepHours: z.coerce.number().min(0).max(24),
  energyScore: z.coerce.number().min(1).max(5),
  workloadScore: z.coerce.number().min(1).max(5),
  notes: z.string().max(1200).optional()
});

type CheckInValues = z.infer<typeof checkInSchema>;

const scoreOptions = [1, 2, 3, 4, 5];
const scoreFields: Array<{
  name: "moodScore" | "stressScore" | "energyScore" | "workloadScore";
  label: string;
  hint: string;
}> = [
  {
    name: "moodScore",
    label: "Mood",
    hint: "1 = very low, 5 = excellent"
  },
  {
    name: "stressScore",
    label: "Stress",
    hint: "1 = low, 5 = severe"
  },
  {
    name: "energyScore",
    label: "Energy",
    hint: "1 = depleted, 5 = strong"
  },
  {
    name: "workloadScore",
    label: "Workload",
    hint: "1 = light, 5 = overloaded"
  }
];

export const CheckInPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const form = useForm<CheckInValues>({
    resolver: zodResolver(checkInSchema),
    defaultValues: {
      moodScore: 3,
      stressScore: 3,
      sleepHours: 7,
      energyScore: 3,
      workloadScore: 3,
      notes: ""
    }
  });

  const mutation = useMutation({
    mutationFn: async (values: CheckInValues) => {
      const payload = new FormData();

      Object.entries(values).forEach(([key, value]) => {
        payload.append(key, String(value ?? ""));
      });

      if (file) {
        payload.append("media", file);
      }

      return api.submitCheckIn(payload);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employee-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["employee-history"] })
      ]);
      toast.success("Wellbeing check-in submitted");
      navigate("/app/employee/history");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to submit check-in");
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

  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr,0.9fr]">
      <Card className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
            Daily check-in
          </p>
          <h2 className="mt-2 text-3xl">Record today&apos;s wellbeing state</h2>
          <p className="mt-2 text-sm text-muted">
            Responses are combined with sentiment and optional DeepFace frame analysis to produce a
            risk score and tailored recommendations.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {scoreFields.map((field) => (
              <label key={field.name} className="block space-y-2">
                <span className="text-sm font-medium text-text">{field.label}</span>
                <select
                  className="w-full rounded-2xl border border-border bg-panel px-4 py-3 text-sm"
                  {...form.register(field.name, { valueAsNumber: true })}
                >
                  {scoreOptions.map((score) => (
                    <option key={score} value={score}>
                      {score}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-muted">{field.hint}</span>
              </label>
            ))}
          </div>

          <Input
            label="Sleep hours"
            type="number"
            min={0}
            max={24}
            step={0.5}
            {...form.register("sleepHours", { valueAsNumber: true })}
            error={form.formState.errors.sleepHours?.message}
          />

          <Textarea
            label="Journal note"
            placeholder="Describe what drove your mood, energy, or stress today."
            {...form.register("notes")}
            error={form.formState.errors.notes?.message}
          />

          <div className="rounded-3xl border border-dashed border-border/70 p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-brand/10 p-3 text-brand">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-text">Optional DeepFace media input</p>
                <p className="mt-1 text-sm text-muted">
                  Upload one image or short video. The backend samples frames, aggregates emotions,
                  and falls back gracefully if DeepFace dependencies are unavailable.
                </p>
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="mt-4 block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-brand file:px-4 file:py-2 file:font-semibold file:text-white"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                />
                {file && fileKind && FileIcon ? (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-panel px-4 py-2 text-sm">
                    <FileIcon className="h-4 w-4 text-brand" />
                    {fileKind.label}: {file.name}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full py-3" disabled={mutation.isPending}>
            {mutation.isPending ? "Submitting..." : "Submit check-in"}
          </Button>
        </form>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
            What happens next
          </p>
          <div className="space-y-3">
            {[
              "Questionnaire responses are normalized into a weighted risk score.",
              "Journal notes contribute a lightweight sentiment signal.",
              "If media is uploaded, DeepFace samples frames and aggregates emotions.",
              "Recommendations are saved with the entry so the history remains auditable."
            ].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-border/70 bg-panelAlt p-4 text-sm text-muted"
              >
                {item}
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
            Privacy note
          </p>
          <p className="text-sm leading-7 text-muted">
            Passwords are never shown in the frontend and media analysis failures do not block
            entry creation. For production use, ensure storage, transport, and retention policies
            match your organisation&apos;s privacy requirements.
          </p>
        </Card>
      </div>
    </div>
  );
};
