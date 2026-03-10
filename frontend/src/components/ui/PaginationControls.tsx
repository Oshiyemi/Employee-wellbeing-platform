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
  const statusText = totalPages > 0 ? `Page ${page} of ${totalPages}` : "No pages yet";
  const totalText = `${total} total item${total === 1 ? "" : "s"}`;

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border/70 bg-panelAlt px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 text-sm leading-6 text-muted">
        {statusText} | {totalText}
        {isFetching ? " | Updating..." : ""}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          variant="ghost"
          className="w-full sm:w-auto"
          onClick={onPrevious}
          disabled={!hasPreviousPage || isFetching}
        >
          Previous
        </Button>
        <Button
          variant="ghost"
          className="w-full sm:w-auto"
          onClick={onNext}
          disabled={!hasNextPage || isFetching}
        >
          Next
        </Button>
      </div>
    </div>
  );
};
