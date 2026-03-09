import type { PropsWithChildren } from "react";
import { cn } from "../../lib/utils";

type BadgeProps = PropsWithChildren<{
  className?: string;
}>;

export const Badge = ({ children, className }: BadgeProps) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize",
      className
    )}
  >
    {children}
  </span>
);

