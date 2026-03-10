import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Card } from "../../components/ui/Card";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDateTime, toHeadlineCase } from "../../lib/utils";

export const AdminAuditPage = () => {
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const logsQuery = useQuery({
    queryKey: ["admin-audit-logs", page, pageSize],
    queryFn: () => api.auditLogs({ page, pageSize }),
    placeholderData: keepPreviousData
  });

  if (logsQuery.isLoading && !logsQuery.data) {
    return <Skeleton className="h-[32rem]" />;
  }

  if (logsQuery.isError || !logsQuery.data) {
    return (
      <Card>
        <p className="text-lg font-semibold">Unable to load the audit trail.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-brand" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
              Audit trail
            </p>
            <h1 className="mt-2 text-3xl">Trace important admin and employee events</h1>
          </div>
        </div>

        <div className="space-y-3">
          {logsQuery.data.logs.map((log) => (
            <div key={log.id} className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{toHeadlineCase(log.action)}</p>
                  <p className="mt-1 break-words text-sm text-muted">
                    {log.actor ? `${log.actor.fullName} (${log.actor.email})` : "System action"}
                  </p>
                </div>
                <p className="text-sm text-muted">{formatDateTime(log.timestamp)}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                <span>{log.entityType}</span>
                <span className="break-all">{log.entityId}</span>
              </div>
            </div>
          ))}
        </div>

        <PaginationControls
          page={logsQuery.data.pagination.page}
          totalPages={logsQuery.data.pagination.totalPages}
          total={logsQuery.data.pagination.total}
          isFetching={logsQuery.isFetching}
          onPrevious={() => setPage((current) => Math.max(1, current - 1))}
          onNext={() =>
            setPage((current) => (logsQuery.data?.pagination.hasNextPage ? current + 1 : current))
          }
        />
      </Card>
    </div>
  );
};
