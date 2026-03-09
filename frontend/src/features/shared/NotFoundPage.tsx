import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export const NotFoundPage = () => (
  <div className="flex min-h-screen items-center justify-center px-4">
    <div className="panel max-w-xl p-10 text-center">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-brand">404</p>
      <h1 className="mb-4 text-4xl">Thrive HQ page not found</h1>
      <p className="mb-8 text-muted">
        The page you requested does not exist or is unavailable in this workspace.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brandStrong"
      >
        <ArrowLeft className="h-4 w-4" />
        Return home
      </Link>
    </div>
  </div>
);
