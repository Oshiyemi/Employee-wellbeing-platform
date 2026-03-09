import { AlertTriangle } from "lucide-react";
import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Button } from "../../components/ui/Button";

export const RouteErrorPage = () => {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Something went wrong while loading Thrive HQ.";

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="panel max-w-xl space-y-5 p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">Route Error</p>
          <h1 className="mt-3 text-4xl">Unable to load this page</h1>
          <p className="mt-3 text-muted">{message}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-2xl border border-border px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-panelAlt"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
};
