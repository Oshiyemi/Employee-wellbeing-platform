import type { PropsWithChildren } from "react";
import { cn } from "../../lib/utils";

type BadgeProps = PropsWithChildren<{
  className?: string;
}>;

export const Badge = ({ children, className }: BadgeProps) => (
  <span
    className={cn(
      "inline-flex min-w-0 max-w-full items-center justify-center rounded-full border px-3 py-1 text-center text-xs font-semibold capitalize leading-4 break-words",
      className
    )}
  >
    {children}
  </span>
);
