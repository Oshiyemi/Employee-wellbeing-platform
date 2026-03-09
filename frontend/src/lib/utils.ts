import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const formatDateTime = (value?: string | Date | null) => {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
};

export const formatShortDate = (value?: string | Date | null) => {
  if (!value) {
    return "N/A";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric"
  }).format(new Date(value));
};

export const riskTone = (riskLevel?: string | null) => {
  switch (riskLevel) {
    case "critical":
      return "bg-danger/15 text-danger border-danger/30";
    case "high":
      return "bg-warning/15 text-warning border-warning/30";
    case "medium":
      return "bg-accent/15 text-accent border-accent/30";
    case "low":
      return "bg-success/15 text-success border-success/30";
    default:
      return "bg-panelAlt text-muted border-border";
  }
};

