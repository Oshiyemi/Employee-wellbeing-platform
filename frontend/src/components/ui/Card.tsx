import type { PropsWithChildren } from "react";
import { cn } from "../../lib/utils";

type CardProps = PropsWithChildren<{
  className?: string;
}>;

export const Card = ({ children, className }: CardProps) => (
  <div className={cn("panel min-w-0 p-5 sm:p-6", className)}>{children}</div>
);
