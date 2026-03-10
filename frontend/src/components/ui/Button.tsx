import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-brandStrong text-white shadow-lg shadow-brand/20 hover:bg-brand disabled:bg-brandStrong/55",
  secondary: "border border-border/80 bg-panel text-text shadow-sm hover:border-brand/30 hover:bg-panelAlt",
  ghost: "bg-transparent text-text hover:bg-panelAlt/70",
  danger: "bg-danger text-white hover:bg-danger/90"
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-center text-sm font-semibold leading-5 whitespace-normal transition duration-200 focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-70",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  )
);

Button.displayName = "Button";
