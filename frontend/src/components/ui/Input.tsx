import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => (
    <label className="block space-y-2">
      {label ? <span className="text-sm font-medium text-text">{label}</span> : null}
      <input
        ref={ref}
        className={cn(
          "w-full rounded-2xl border border-border bg-panel px-4 py-3 text-sm text-text placeholder:text-muted/80 focus:border-brand",
          error && "border-danger/70",
          className
        )}
        {...props}
      />
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  )
);

Input.displayName = "Input";

