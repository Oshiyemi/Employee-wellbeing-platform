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

export const formatDate = (value?: string | Date | null) => {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium"
  }).format(new Date(value));
};

export const formatRelativeDays = (value?: string | Date | null) => {
  if (!value) {
    return "No date";
  }

  const diff = new Date(value).getTime() - Date.now();
  const days = Math.round(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return "today";
  }

  if (days > 0) {
    return `in ${days} day${days === 1 ? "" : "s"}`;
  }

  const absoluteDays = Math.abs(days);
  return `${absoluteDays} day${absoluteDays === 1 ? "" : "s"} ago`;
};

export const riskTone = (riskLevel?: string | null) => {
  switch (riskLevel) {
    case "critical":
      return "bg-danger/15 text-danger border-danger/30";
    case "high":
      return "bg-warning/15 text-warning border-warning/30";
    case "moderate":
      return "bg-accent/15 text-accent border-accent/30";
    case "low":
      return "bg-success/15 text-success border-success/30";
    default:
      return "bg-panelAlt text-muted border-border";
  }
};

export const notificationTone = (type?: string | null) => {
  switch (type) {
    case "high_risk":
      return "bg-danger/10 text-danger";
    case "repeated_stress":
      return "bg-warning/10 text-warning";
    default:
      return "bg-brand/10 text-brand";
  }
};

export const toHeadlineCase = (value: string) =>
  value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase())
    .join(" ");
