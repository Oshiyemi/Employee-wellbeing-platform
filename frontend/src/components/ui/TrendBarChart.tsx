import { cn } from "../../lib/utils";

type TrendBarChartDatum = {
  id: string;
  label: string;
  value: number;
  caption?: string;
};

type TrendBarChartProps = {
  data: TrendBarChartDatum[];
  emptyState?: string;
  heightClassName?: string;
  className?: string;
  hideAlternateLabelsOnMobile?: boolean;
  valueClassName?: string;
};

export const TrendBarChart = ({
  data,
  emptyState = "No chart data available yet.",
  heightClassName = "h-64",
  className,
  hideAlternateLabelsOnMobile = false,
  valueClassName
}: TrendBarChartProps) => {
  if (!data.length) {
    return (
      <div className="rounded-3xl border border-dashed border-border/70 bg-panelAlt/70 px-4 py-5 text-sm text-muted">
        {emptyState}
      </div>
    );
  }

  return (
    <div className={cn("min-w-0", className)}>
      <div
        className={cn("grid min-w-0 items-end gap-2", heightClassName)}
        style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}
      >
        {data.map((point, index) => (
          <div key={point.id} className="flex min-w-0 h-full flex-col justify-end">
            <div
              className="rounded-t-[1.15rem] bg-gradient-to-t from-brand via-brand to-accent"
              style={{ height: `${Math.max(point.value, 8)}%` }}
            />

            <div className="mt-2 min-w-0">
              <p
                className={cn(
                  "text-center text-[11px] font-medium leading-4 text-muted",
                  hideAlternateLabelsOnMobile && index % 2 === 1 && "hidden sm:block"
                )}
              >
                {point.label}
              </p>
              {point.caption ? (
                <p
                  className={cn(
                    "mt-1 text-center text-[11px] leading-4 text-text/80",
                    hideAlternateLabelsOnMobile && index % 2 === 1 && "hidden sm:block",
                    valueClassName
                  )}
                >
                  {point.caption}
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
