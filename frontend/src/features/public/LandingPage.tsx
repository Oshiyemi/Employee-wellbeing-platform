import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Building2,
  Clock3,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../auth/auth-context";

const previewMetrics = [
  { label: "Companies isolated", value: "100%" },
  { label: "Check-ins tracked", value: "Realtime" },
  { label: "High-risk alerts", value: "Async" }
];

const features = [
  {
    icon: Activity,
    title: "Structured wellbeing check-ins",
    description:
      "Capture stress, mood, workload, sleep, balance, and support needs in a format teams can act on."
  },
  {
    icon: Building2,
    title: "Company-level analytics",
    description:
      "Surface trends, burnout risk distribution, recent check-ins, and workforce patterns without cross-company leakage."
  },
  {
    icon: ShieldCheck,
    title: "Admin governance",
    description:
      "Provision employees, reset passwords, deactivate access, review history, and keep a traceable audit trail."
  },
  {
    icon: Clock3,
    title: "Non-blocking background jobs",
    description:
      "Keep the API responsive while analytics aggregation, notifications, and optional experimental signals run asynchronously."
  }
];

export const LandingPage = () => {
  const navigate = useNavigate();
  const { enterDemo } = useAuth();
  const [loadingRole, setLoadingRole] = useState<"admin" | "employee" | null>(null);

  const launchDemo = async (role: "admin" | "employee") => {
    try {
      setLoadingRole(role);
      const session = await enterDemo(role);
      toast.success(`Signed into the ${role} demo workspace`);
      navigate(session.user.role === "admin" ? "/app/admin" : "/app/employee", { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to start the demo");
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen px-4 py-4 md:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-7xl flex-col gap-6">
        <header className="panel-soft flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold">Thrive HQ</p>
              <p className="text-sm text-muted">Employee Wellbeing Intelligence Platform</p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-2xl border border-border px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-panelAlt"
            >
              Employee login
            </Link>
            <Link
              to="/admin-login"
              className="inline-flex items-center justify-center rounded-2xl border border-border px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-panelAlt"
            >
              Admin login
            </Link>
            <Button onClick={() => void launchDemo("admin")} disabled={loadingRole !== null}>
              {loadingRole === "admin" ? "Opening demo..." : "Try admin demo"}
            </Button>
          </div>
        </header>

        <main className="grid flex-1 gap-6 lg:grid-cols-[1.08fr,0.92fr]">
          <section className="panel relative overflow-hidden p-8 md:p-10">
            <div className="absolute inset-0 bg-hero-mesh opacity-90" />
            <div className="relative z-10 flex h-full flex-col justify-between gap-10">
              <div>
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-2 text-sm font-semibold text-brand"
                >
                  <Sparkles className="h-4 w-4" />
                  Multi-tenant internal wellbeing intelligence
                </motion.div>
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className="mt-8 max-w-3xl text-5xl leading-tight md:text-6xl"
                >
                  See workforce wellbeing clearly, act earlier, and keep support grounded in real
                  trends.
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mt-5 max-w-2xl text-base leading-8 text-muted md:text-lg"
                >
                  Thrive HQ helps HR and people teams track wellbeing over time with structured
                  check-ins, company analytics, admin controls, alerts, and optional experimental
                  emotion analysis that stays secondary to the core product.
                </motion.p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button className="px-5 py-3" onClick={() => navigate("/admin-login")}>
                    Sign in as admin
                  </Button>
                  <Button
                    variant="secondary"
                    className="px-5 py-3"
                    onClick={() => navigate("/login")}
                  >
                    Sign in as employee
                  </Button>
                  <Button
                    variant="ghost"
                    className="px-5 py-3"
                    onClick={() => void launchDemo("employee")}
                    disabled={loadingRole !== null}
                  >
                    {loadingRole === "employee" ? "Opening demo..." : "Try employee demo"}
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {previewMetrics.map((metric) => (
                  <div key={metric.label} className="panel-soft p-5">
                    <p className="text-sm text-muted">{metric.label}</p>
                    <p className="mt-3 text-3xl font-semibold">{metric.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-6">
            <div className="panel p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                    Product overview
                  </p>
                  <h2 className="mt-3 text-3xl">Built for HR, people operations, and managers</h2>
                </div>
                <UsersRound className="h-8 w-8 text-brand" />
              </div>

              <div className="mt-6 space-y-4">
                {features.map((feature, index) => {
                  const Icon = feature.icon;

                  return (
                    <motion.div
                      key={feature.title}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 * index }}
                      className="rounded-3xl border border-border/70 bg-panelAlt/85 p-5"
                    >
                      <div className="flex items-start gap-4">
                        <div className="mt-1 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-lg font-semibold">{feature.title}</p>
                          <p className="mt-2 text-sm leading-7 text-muted">{feature.description}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="panel overflow-hidden p-0">
              <div className="border-b border-border/70 px-7 py-5">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Dashboard preview
                </p>
                <h2 className="mt-3 text-2xl">A modern internal SaaS workspace</h2>
              </div>

              <div className="grid gap-4 p-6 md:grid-cols-[1fr,0.84fr]">
                <div className="rounded-3xl bg-slate-950 p-5 text-slate-50">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-200/80">
                      Company trend
                    </p>
                    <ArrowRight className="h-4 w-4 text-teal-200/80" />
                  </div>
                  <div className="mt-6 grid h-44 grid-cols-7 items-end gap-3">
                    {[38, 46, 42, 58, 64, 61, 72].map((value, index) => (
                      <div key={index} className="flex h-full flex-col justify-end">
                        <div
                          className="rounded-t-2xl bg-gradient-to-t from-emerald-500 to-amber-300"
                          style={{ height: `${value}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="mt-5 text-sm text-slate-300">
                    Stress trend, wellbeing average, and recent check-in volume update without blocking
                    the main API.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded-3xl border border-border/70 bg-panelAlt/80 p-5">
                    <p className="text-sm font-semibold text-text">Admin controls</p>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      Create employees, assign departments, deactivate access, reset passwords, and
                      inspect personal history under company isolation.
                    </p>
                  </div>
                  <div className="rounded-3xl border border-border/70 bg-panelAlt/80 p-5">
                    <p className="text-sm font-semibold text-text">Secure demos</p>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      Guest admin and employee workspaces stay active for 7 days, then expire
                      automatically with anti-abuse protections.
                    </p>
                  </div>
                  <div className="rounded-3xl border border-border/70 bg-panelAlt/80 p-5">
                    <p className="text-sm font-semibold text-text">Audit + notifications</p>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      Record admin actions and generate alerts when burnout risk spikes or high stress
                      repeats.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
