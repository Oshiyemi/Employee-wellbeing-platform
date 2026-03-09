import { cn } from "../../lib/utils";

type SkeletonProps = {
  className?: string;
};

export const Skeleton = ({ className }: SkeletonProps) => (
  <div className={cn("animate-pulse rounded-2xl bg-panelAlt/80", className)} />
);

