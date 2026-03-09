import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAuth } from "./auth-context";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required")
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type LoginPageProps = {
  intendedRole?: "admin" | "employee";
};

const showDevCredentialsHint = import.meta.env.DEV;

export const LoginPage = ({ intendedRole = "employee" }: LoginPageProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isReady, login, logout, register, session } = useAuth();
  const isAdminLogin = intendedRole === "admin";
  const [mode, setMode] = useState<"login" | "register">("login");

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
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

      toast.success("Signed in successfully");
      goToWorkspace(nextSession.user.role);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign in");
    }
  });

  const submitRegister = registerForm.handleSubmit(async (values) => {
    try {
      const nextSession = await register(values);
      toast.success("Employee account created");
      goToWorkspace(nextSession.user.role);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create account");
    }
  });

  if (isReady && session) {
    return <Navigate to={session.user.role === "admin" ? "/app/admin" : "/app/employee"} replace />;
  }

  return (
    <div className="min-h-screen px-4 py-6 md:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1.15fr,0.85fr]">
        <section className="panel relative overflow-hidden p-8 md:p-10">
          <div className="absolute inset-0 bg-hero-mesh opacity-90" />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-2 text-sm font-semibold text-brand">
                <Sparkles className="h-4 w-4" />
                Employee wellbeing intelligence
              </div>
              <h1 className="mt-8 max-w-2xl text-4xl leading-tight md:text-6xl">
                Detect strain early. Track mental health with structured signals and AI-assisted review.
              </h1>
              <p className="mt-5 max-w-xl text-base text-muted md:text-lg">
                A focused MVP for confidential check-ins, risk scoring, DeepFace-assisted emotion
                aggregation, recommendations, and admin analytics.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  title: "Mental Health Tracker",
                  description: "Structured check-ins with journaling, trends, and emotion-aware context."
                },
                {
                  title: "Actionable Recommendations",
                  description: "Support plans prioritised from workload, recovery, and escalation signals."
                },
                {
                  title: "Admin Oversight",
                  description: "High-risk surfacing, trend analytics, and employee-level visibility."
                }
              ].map((item) => (
                <div key={item.title} className="panel-soft p-4">
                  <h2 className="text-lg">{item.title}</h2>
                  <p className="mt-2 text-sm text-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel p-6 md:p-8">
          {!isAdminLogin ? (
            <div className="flex rounded-full bg-panelAlt p-1">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === "login" ? "bg-brand text-white" : "text-muted"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === "register" ? "bg-brand text-white" : "text-muted"
                }`}
              >
                Register employee
              </button>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            {mode === "login" || isAdminLogin ? (
              <motion.form
                key="login"
                onSubmit={submitLogin}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="mt-6 space-y-4"
              >
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                    {isAdminLogin ? "Admin access" : "Secure access"}
                  </p>
                  <h2 className="mt-2 text-3xl">
                    {isAdminLogin ? "Admin sign in" : "Welcome back"}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {isAdminLogin
                      ? "Use the seeded admin account from the local credentials file to reach the admin dashboard."
                      : "Sign in with your seeded demo account or a registered employee account."}
                  </p>
                </div>

                <Input
                  label="Email"
                  placeholder="you@company.com"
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

                <Button
                  type="submit"
                  className="w-full py-3"
                  disabled={loginForm.formState.isSubmitting}
                >
                  {loginForm.formState.isSubmitting
                    ? "Signing in..."
                    : isAdminLogin
                      ? "Sign in to admin"
                      : "Sign in"}
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="register"
                onSubmit={submitRegister}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="mt-6 space-y-4"
              >
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                    Employee onboarding
                  </p>
                  <h2 className="mt-2 text-3xl">Create an employee account</h2>
                  <p className="mt-2 text-sm text-muted">
                    Admin accounts must be created through the secure seed flow.
                  </p>
                </div>

                <Input
                  label="Full name"
                  placeholder="Ada Lovelace"
                  {...registerForm.register("fullName")}
                  error={registerForm.formState.errors.fullName?.message}
                />
                <Input
                  label="Email"
                  placeholder="employee@company.com"
                  {...registerForm.register("email")}
                  error={registerForm.formState.errors.email?.message}
                />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Choose a strong password"
                  {...registerForm.register("password")}
                  error={registerForm.formState.errors.password?.message}
                />

                <Button
                  type="submit"
                  className="w-full py-3"
                  disabled={registerForm.formState.isSubmitting}
                >
                  {registerForm.formState.isSubmitting ? "Creating account..." : "Create account"}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>

          {showDevCredentialsHint ? (
            <div className="mt-6 rounded-3xl border border-brand/15 bg-brand/5 p-4">
              <p className="text-sm font-semibold text-text">Development mode</p>
              <p className="mt-1 text-sm text-muted">
                Demo credentials are available in <code>dev-login-credentials.txt</code> after
                running the local seed flow. Passwords are never shown in the browser. Admin
                access uses <code>/admin-login</code>; employee access uses <code>/login</code>.
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
};

export const EmployeeLoginPage = () => <LoginPage intendedRole="employee" />;

export const AdminLoginPage = () => <LoginPage intendedRole="admin" />;
