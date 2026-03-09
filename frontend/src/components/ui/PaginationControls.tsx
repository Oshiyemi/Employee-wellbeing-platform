import { Button } from "./Button";

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  total: number;
  isFetching?: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export const PaginationControls = ({
  page,
  totalPages,
  total,
  isFetching = false,
  onPrevious,
  onNext
}: PaginationControlsProps) => {
  const hasPreviousPage = page > 1;
  const hasNextPage = totalPages > 0 && page < totalPages;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-panelAlt px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-muted">
        {totalPages > 0 ? `Page ${page} of ${totalPages}` : "No pages yet"} · {total} total item
        {total === 1 ? "" : "s"}
        {isFetching ? " · Updating..." : ""}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onPrevious} disabled={!hasPreviousPage || isFetching}>
          Previous
        </Button>
        <Button variant="ghost" onClick={onNext} disabled={!hasNextPage || isFetching}>
          Next
        </Button>
      </div>
    </div>
  );
};
