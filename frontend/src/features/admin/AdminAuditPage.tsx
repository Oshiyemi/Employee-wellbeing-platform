import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Modal } from "../../components/ui/Modal";
import { PaginationControls } from "../../components/ui/PaginationControls";
import { Skeleton } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import type { AuditLog } from "../../lib/types";
import { formatDateTime, toHeadlineCase } from "../../lib/utils";

export const AdminAuditPage = () => {
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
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
    <>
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
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{toHeadlineCase(log.action)}</p>
                    <p className="mt-1 text-preview-2 break-words text-sm text-muted">
                      {log.actor ? `${log.actor.fullName} (${log.actor.email})` : "System action"}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-2 text-left sm:items-end sm:text-right">
                    <p className="text-sm text-muted">{formatDateTime(log.timestamp)}</p>
                    <Button variant="secondary" className="px-3 py-2" onClick={() => setSelectedLog(log)}>
                      View More
                    </Button>
                  </div>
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

      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        size="lg"
        title={selectedLog ? toHeadlineCase(selectedLog.action) : "Audit log details"}
        description="Expanded event metadata for the selected audit trail entry."
      >
        {selectedLog ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted">Timestamp</p>
                <p className="mt-2 text-lg font-semibold">{formatDateTime(selectedLog.timestamp)}</p>
              </div>
              <div className="rounded-2xl border border-border/70 bg-panelAlt p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-muted">Entity Type</p>
                <p className="mt-2 text-lg font-semibold">{selectedLog.entityType}</p>
              </div>
            </div>

            <div className="rounded-3xl border border-border/70 p-5">
              <p className="text-sm font-semibold text-text">Actor</p>
              <p className="mt-2 text-sm leading-7 text-muted">
                {selectedLog.actor
                  ? `${selectedLog.actor.fullName} (${selectedLog.actor.email})`
                  : "System action"}
              </p>
            </div>

            <div className="rounded-3xl border border-border/70 p-5">
              <p className="text-sm font-semibold text-text">Entity ID</p>
              <p className="mt-2 break-all text-sm leading-7 text-muted">{selectedLog.entityId}</p>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
};
