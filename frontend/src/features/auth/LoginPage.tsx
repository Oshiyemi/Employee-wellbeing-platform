import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowLeft, Building2, Sparkles } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { getRequestErrorMessage } from "../../lib/request-errors";
import { formatDate } from "../../lib/utils";
import { useAuth } from "./auth-context";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required")
});

type LoginValues = z.infer<typeof loginSchema>;
type LoginPageProps = {
  intendedRole?: "admin" | "employee";
};

const showDevCredentialsHint = import.meta.env.DEV;

export const LoginPage = ({ intendedRole = "employee" }: LoginPageProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { enterDemo, isReady, login, logout, session } = useAuth();
  const isAdminLogin = intendedRole === "admin";
  const currentWorkspacePath = session?.user.role === "admin" ? "/app/admin" : "/app/employee";
  const [demoLoading, setDemoLoading] = useState<"admin" | "employee" | null>(null);
  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const goToWorkspace = (role: "admin" | "employee") => {
    const from = (location.state as { from?: string } | null)?.from;

    if (from) {
      navigate(from, { replace: true });
      return;
    }

    navigate(role === "admin" ? "/app/admin" : "/app/employee", { replace: true });
  };

  const submitLogin = loginForm.handleSubmit(async (values) => {
    try {
      const nextSession = await login(values);

      if (isAdminLogin && nextSession.user.role !== "admin") {
        logout();
        toast.error("Use the employee login page for employee accounts");
        return;
      }

      if (!isAdminLogin && nextSession.user.role !== "employee") {
        toast.error("Use the admin login page for admin accounts");
        logout();
        return;
      }

      toast.success("Signed in successfully");
      goToWorkspace(nextSession.user.role);
    } catch (error) {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Sign in",
          fallback: "Unable to sign in."
        })
      );
    }
  });

  const submitDemo = async (role: "admin" | "employee") => {
    try {
      setDemoLoading(role);
      const nextSession = await enterDemo(role);
      toast.success(`${role === "admin" ? "Guest Admin" : "Guest Employee"} demo ready`);
      goToWorkspace(nextSession.user.role);
    } catch (error) {
      toast.error(
        getRequestErrorMessage(error, {
          action: "Demo access",
          fallback: "Unable to start demo session."
        })
      );
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden px-4 py-6 md:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1.05fr,0.95fr]">
        <section className="panel relative overflow-hidden p-8 md:p-10">
          <div className="absolute inset-0 bg-hero-mesh opacity-90" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-8">
            <div>
              <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
                <ArrowLeft className="h-4 w-4" />
                Back to Thrive HQ
              </Link>
              <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-2 text-sm font-semibold text-brand">
                <Sparkles className="h-4 w-4" />
                {isAdminLogin ? "Admin workspace access" : "Employee workspace access"}
              </div>
              <h1 className="mt-8 max-w-2xl text-4xl leading-tight md:text-5xl">
                {isAdminLogin
                  ? "Monitor company wellbeing trends, manage employees, and respond faster."
                  : "Stay connected to your own wellbeing trends, check-ins, and next steps."}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-muted md:text-lg">
                {isAdminLogin
                  ? "Admins represent HR or people operations for a single company. Use assigned credentials to manage employees and review analytics."
                  : "Employees sign in with credentials assigned by their admin. There is no public self-registration in Thrive HQ."}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="panel-soft p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                  Secure access
                </p>
                <p className="mt-3 text-sm leading-7 text-muted">
                  Role-based routing keeps employees on personal pages and admins in company-level
                  analytics and account management.
                </p>
              </div>
              <div className="panel-soft p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                  Demo access
                </p>
                <p className="mt-3 text-sm leading-7 text-muted">
                  Guest admin and employee demos stay active for 7 days. Demo data persists during that
                  window, then access is revoked automatically.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel p-6 md:p-8">
          {isReady && session ? (
            <div className="mb-6 rounded-3xl border border-brand/20 bg-brand/5 p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                Active session
              </p>
              <h2 className="mt-2 text-2xl">You are already signed in</h2>
              <p className="mt-3 text-sm leading-7 text-muted">
                Signed in as{" "}
                <span className="font-semibold text-text break-all">{session.user.email}</span> for{" "}
                <span className="font-semibold text-text">{session.user.company.name}</span>.
                Continuing below with different credentials or a demo workspace will replace the current
                session.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => navigate(currentWorkspacePath, { replace: true })}>
                  Continue to current workspace
                </Button>
                <Button variant="secondary" onClick={logout}>
                  Sign out first
                </Button>
              </div>
            </div>
          ) : null}

          <motion.form
            onSubmit={submitLogin}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                {isAdminLogin ? "Company admin sign in" : "Employee sign in"}
              </p>
              <h2 className="mt-3 text-3xl">
                {isAdminLogin ? "Access the admin console" : "Access your wellbeing workspace"}
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                {isAdminLogin
                  ? "Use the seeded admin account from the local development credentials file, or start a guest admin demo."
                  : "Use the employee account assigned by your admin, or start a guest employee demo."}
              </p>
            </div>

            <Input
              label="Email"
              placeholder={isAdminLogin ? "admin@company.com" : "employee@company.com"}
              {...loginForm.register("email")}
              error={loginForm.formState.errors.email?.message}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              {...loginForm.register("password")}
              error={loginForm.formState.errors.password?.message}
            />

            <Button type="submit" className="w-full py-3" disabled={loginForm.formState.isSubmitting}>
              {loginForm.formState.isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </motion.form>

          <div className="mt-6 rounded-3xl border border-border/70 bg-panelAlt/80 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                  Demo workspace
                </p>
                <h3 className="mt-2 text-xl">Explore Thrive HQ without creating accounts</h3>
              </div>
              <Building2 className="h-5 w-5 text-brand" />
            </div>
            <p className="mt-3 text-sm leading-7 text-muted">
              Device fingerprinting, browser tokens, and IP association prevent repeated guest trial
              resets during the 7-day demo period.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={() => void submitDemo("admin")}
                disabled={demoLoading !== null}
              >
                {demoLoading === "admin" ? "Opening admin demo..." : "Guest Admin"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => void submitDemo("employee")}
                disabled={demoLoading !== null}
              >
                {demoLoading === "employee" ? "Opening employee demo..." : "Guest Employee"}
              </Button>
            </div>
          </div>

          {showDevCredentialsHint ? (
            <div className="mt-6 rounded-3xl border border-brand/15 bg-brand/5 p-4">
              <p className="text-sm font-semibold text-text">Development mode</p>
              <p className="mt-1 text-sm leading-7 text-muted">
                Local credentials are written to <code>dev-login-credentials.txt</code> after running
                the seed flow. The file includes frontend and backend URLs, admin and employee login
                routes, and the currently generated accounts.
              </p>
              {session?.demo?.expiresAt ? (
                <p className="mt-2 text-sm text-muted">
                  Active demo expires on {formatDate(session.demo.expiresAt)}.
                </p>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
};

export const EmployeeLoginPage = () => <LoginPage intendedRole="employee" />;

export const AdminLoginPage = () => <LoginPage intendedRole="admin" />;
