import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { getRequestErrorMessage } from "../../lib/request-errors";
import { useAuth } from "../auth/auth-context";

const platformSignals = [
  { label: "Structured check-ins", value: "Daily signals" },
  { label: "Company analytics", value: "Role-based" },
  { label: "Support alerts", value: "Actionable" }
];

type WorkspaceLinkProps = {
  title: string;
  description: string;
  to: string;
  icon: typeof ShieldCheck;
};

const WorkspaceLink = ({ title, description, to, icon: Icon }: WorkspaceLinkProps) => (
  <Link
    to={to}
    className="group flex min-h-[8.5rem] min-w-0 flex-col justify-between rounded-3xl border border-border/70 bg-panelAlt/75 p-5 transition hover:border-brand/35 hover:bg-panel"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
        <Icon className="h-5 w-5" />
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-brand" />
    </div>
    <div className="min-w-0">
      <p className="text-base font-semibold text-text">{title}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
    </div>
  </Link>
);

type DemoButtonProps = {
  title: string;
  description: string;
  role: "admin" | "employee";
  icon: typeof Building2;
  isLoading: boolean;
  disabled: boolean;
  onLaunch: (role: "admin" | "employee") => Promise<void>;
};

const DemoButton = ({
  title,
  description,
  role,
  icon: Icon,
  isLoading,
  disabled,
  onLaunch
}: DemoButtonProps) => (
  <Button
    variant="secondary"
    className="min-h-[8.5rem] w-full flex-col items-start justify-between rounded-3xl border-border/70 bg-panelAlt/75 p-5 text-left hover:bg-panel"
    disabled={disabled}
    onClick={() => void onLaunch(role)}
  >
    <div className="flex w-full items-start justify-between gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
        {isLoading ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
    </div>
    <div className="min-w-0">
      <p className="text-base font-semibold text-text">{title}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
    </div>
  </Button>
);

export const LandingPage = () => {
  const navigate = useNavigate();
  const { enterDemo } = useAuth();
  const [loadingRole, setLoadingRole] = useState<"admin" | "employee" | null>(null);

  const launchDemo = async (role: "admin" | "employee") => {
    try {
      setLoadingRole(role);
      const session = await enterDemo(role);
      toast.success(`${role === "admin" ? "Admin" : "Employee"} demo ready`);
      navigate(session.user.role === "admin" ? "/app/admin" : "/app/employee", { replace: true });
    } catch (error) {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Demo access",
          fallback: "Unable to start demo session."
        })
      );
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden px-4 py-4 md:px-6 md:py-5 lg:h-[100dvh] lg:overflow-hidden">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl flex-col gap-4 lg:h-[calc(100dvh-2.5rem)]">
        <header className="panel-soft flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold text-text">Thrive HQ</p>
              <p className="text-sm text-muted">Employee Wellbeing Intelligence Platform</p>
            </div>
          </Link>

          <div className="rounded-full border border-border/70 bg-panel/80 px-4 py-2 text-sm text-muted">
            Structured check-ins, analytics, and proactive support
          </div>
        </header>

        <main className="grid flex-1 gap-4 lg:min-h-0 lg:grid-cols-[0.96fr,1.04fr]">
          <section className="panel relative overflow-hidden px-6 py-6 md:px-8 md:py-7 lg:flex lg:min-h-0 lg:flex-col lg:justify-between">
            <div className="absolute inset-0 bg-hero-mesh opacity-90" />
            <div className="relative z-10 min-w-0">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-2 text-sm font-semibold text-brand"
              >
                <Sparkles className="h-4 w-4" />
                Internal wellbeing intelligence
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="mt-5 max-w-3xl text-4xl leading-tight md:text-5xl lg:text-[3.15rem]"
              >
                Company wellbeing, without guesswork.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mt-4 max-w-2xl text-sm leading-7 text-muted md:text-base"
              >
                Track stress, mood, workload, recovery, and burnout risk with structured check-ins,
                company analytics, and support signals that stay clear and actionable.
              </motion.p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {platformSignals.map((signal) => (
                  <div key={signal.label} className="rounded-2xl border border-border/70 bg-panel/75 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted">{signal.label}</p>
                    <p className="mt-2 text-lg font-semibold text-text">{signal.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 mt-6 rounded-3xl border border-border/70 bg-panel/80 p-5 lg:mt-8">
              <p className="text-sm font-semibold text-text">Built for concise, usable workflows</p>
              <div className="mt-4 grid gap-3 text-sm text-muted sm:grid-cols-2">
                <p>Admins move from company health signals straight into employee action.</p>
                <p>Employees get fast check-ins, personal trends, and practical next-step guidance.</p>
              </div>
            </div>
          </section>

          <section className="panel flex min-h-0 flex-col p-6 md:p-7">
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                Choose a workspace
              </p>
              <h2 className="mt-3 text-3xl">Sign in or launch a demo</h2>
              <p className="mt-3 text-sm leading-7 text-muted">
                Real accounts use assigned credentials. Demo workspaces stay active for 7 days and
                redirect straight into a usable admin or employee experience.
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <WorkspaceLink
                to="/admin-login"
                title="Admin login"
                description="HR and people operations workspace"
                icon={ShieldCheck}
              />
              <WorkspaceLink
                to="/login"
                title="Employee login"
                description="Personal check-ins, history, and recommendations"
                icon={UsersRound}
              />
              <DemoButton
                title="Admin demo"
                description="Explore company analytics, alerts, and employee management"
                role="admin"
                icon={Building2}
                isLoading={loadingRole === "admin"}
                disabled={loadingRole !== null}
                onLaunch={launchDemo}
              />
              <DemoButton
                title="Employee demo"
                description="Explore a personal dashboard with seeded check-in history"
                role="employee"
                icon={Sparkles}
                isLoading={loadingRole === "employee"}
                disabled={loadingRole !== null}
                onLaunch={launchDemo}
              />
            </div>

            <div className="mt-5 rounded-3xl border border-border/70 bg-panelAlt/80 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text">Demo sessions stay lightweight</p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Seeded company data opens immediately and stays on the same device for 7 days.
                  </p>
                </div>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  7-day access
                </span>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
